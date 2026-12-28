import { milestones } from "./milestones.mjs";
import { examinations, twoCyclePromotion } from "./examinations.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { openDatabase } from "../src/server/db/index.ts";
import { createRouter } from "../src/server/router.ts";
import { management } from "./management.mjs";
import { operations } from "../src/server/api/policy.ts";
import { createRouterClient as clientFor } from "@orpc/server";
import { mailSettings } from "../workers/execution/mail-settings.ts";
import { target } from "../deployment.ts";

test("Only explicit production builds bind the live school", () => {
  const original = process.env.DOJANG_ENV;
  try {
    delete process.env.DOJANG_ENV;
    const local = target();
    assert.equal(local.url, "http://localhost:3000");
    process.env.DOJANG_ENV = "preview";
    assert.throws(() => target(), /Invalid target/);
    process.env.DOJANG_ENV = "production";
    const live = target();
    assert.equal(live.url, "https://app.jidokwantkd.com");
    assert.equal(live.suffix, "");
    assert.notEqual(live.queue, local.queue);
    assert.notDeepEqual(live.DB, local.DB);
    assert.notDeepEqual(live.files, local.files);
  } finally {
    if (original === undefined) delete process.env.DOJANG_ENV;
    else process.env.DOJANG_ENV = original;
  }
});

test("Mail settings use a test sender locally and validate overrides", () => {
  assert.equal(mailSettings("development", {}).from, "portal@example.test");
  assert.throws(() => mailSettings("production", { EMAIL_FROM: "invalid" }));
  assert.deepEqual(mailSettings("production", { EMAIL_FROM: "" }), {
    from: "portal@notify.jidokwantkd.com",
  });
});

test("School lifecycle and permission boundaries", async (t) => {
  const covered = new Set();
  function createRouterClient(...args) {
    const client = clientFor(...args),
      wrapped = {};
    for (const op of operations) {
      const [domain, name] = op.split(".");
      wrapped[domain] ??= {};
      wrapped[domain][name] = async (input) => {
        const result = await client[domain][name](input);
        covered.add(op);
        return result;
      };
    }
    return wrapped;
  }
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      modules: true,
      script: "export default {fetch(){return new Response()}}",
      d1Databases: ["DB"],
      d1Persist: false,
    }),
  );
  t.after(() => mf.dispose());
  const client = await mf.getD1Database("DB");
  for (const f of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await client.batch(
      readFileSync("migrations/" + f, "utf8")
        .split("--> statement-breakpoint")
        .filter((x) => x.trim())
        .map((s) => client.prepare(s)),
    );
  }
  const sql = (q, ...args) =>
    client
      .prepare(q.replace(/@(\w+)/g, '"dojang-core_$1"'))
      .bind(...args)
      .all();
  const db = openDatabase(client);
  function api(role, id = role) {
    return createRouterClient(
      createRouter(
        db,
        {
          api: {
            getSession: async () => ({
              user: { id, role, twoFactorEnabled: true },
            }),
          },
        },
        {
          BETTER_AUTH_URL: "http://localhost:3000",
          BETTER_AUTH_SECRET: "Y".repeat(32),
          INVITATION_SECRET: "I".repeat(32),
        },
      ),
      { context: { headers: new Headers() } },
    );
  }
  const admin = api("admin"),
    student = api("student"),
    guardian = api("guardian");
  for (const id of ["student", "guardian"])
    await sql(
      "INSERT INTO @user(id,name,email) VALUES(?,?,?)",
      id,
      id,
      id + "@test.invalid",
    );
  const catalog = (await admin.ranks.list({ limit: 100 })).items;
  const { belts, rankPaths } = await import("../src/ranks.ts");
  assert.deepEqual(
    catalog.map((r) => [r.id, r.name]),
    belts.map((r) => [r.code, r.name]),
  );
  assert.equal(catalog.length, 23);
  assert.deepEqual(
    (
      await sql(
        "SELECT a.code AS f,b.code AS t FROM @rank_path p JOIN @ranks a ON a.id=p.source JOIN @ranks b ON b.id=p.target",
      )
    ).results
      .map((r) => r.f + ":" + r.t)
      .sort(),
    rankPaths.map((p) => p.key).sort(),
  );
  const rank = catalog[0];
  await assert.rejects(admin.ranks.get({ id: "GUP_11" }));
  await assert.rejects(
    admin.examinations.setRule({
      from: "GUP_10",
      to: "GUP_8",
      minimumCycles: 1,
    }),
  );
  await assert.rejects(
    admin.examinations.setRule({
      from: "DAN_9",
      to: "GUP_10",
      minimumCycles: 1,
    }),
  );
  const config = {
    name: "School",
    timezone: "America/Managua",
    locale: "es-NI",
    adultAge: 18,
    correctionHours: 12,
    lateMinutes: 5,
    address: "School",
    phone: "123",
  };
  await admin.settings.initialize({ config: { ...config, name: "Initial" } });
  await admin.settings.update({ config: { ...config, lateMinutes: 0 } });
  assert.equal((await admin.settings.get({})).lateMinutes, 0);
  await admin.settings.update({ config });
  assert.deepEqual(await admin.settings.get({}), config);
  const profile = {
    firstName: "Test",
    lastName: "Student",
    birthDate: "2015-01-01",
    rankId: rank.id,
  };
  const { studentId } = await admin.students.create(profile);
  await sql("UPDATE @persons SET user_id=?", "student");
  const group = await admin.groups.create({ name: "Test" });
  await admin.enrollment.create({ studentId, groupId: group.id });
  const { id: classId } = await admin.classes.create({
    start: Date.now(),
    end: Date.now() + 3600000,
    groups: [group.id],
  });
  await assert.rejects(api("student", "stranger").classes.start({ classId }));
  await admin.classes.start({ classId });

  const { attendanceStream } = await import("../src/server/api/stream.ts");
  const openStream = (role, userId = role) =>
    attendanceStream(
      new Request(
        "http://localhost/rpc/v1/attendance/stream?classId=" + classId,
      ),
      async () => ({ roles: [role], userId, db }),
    );
  await assert.rejects(openStream("student", "stranger"));
  await assert.rejects(openStream("guardian"));
  const stream = await openStream("admin");
  const reader = stream.body.getReader();
  const event = async () => {
    const { value } = await reader.read();
    const frame = new TextDecoder().decode(value);
    assert.match(frame, /event: roster/);
    return JSON.parse(frame.split("data: ")[1]);
  };
  const before = await event();
  assert.ok(!("windowOpen" in before));
  assert.equal(before.items[0].status, null);
  assert.equal(before.items[0].studentId, studentId);

  const digital = await student.identification.getStudentCard({ studentId });
  const { publicCard } = await import("../src/server/services/public-card.ts");
  await sql(
    "UPDATE @medical SET emergency_name=?,emergency_phone=?,allergies=? WHERE person_id=(SELECT person_id FROM @registration WHERE student_id=?)",
    "A & B",
    "+1 202 555 0101",
    "<test>",
    studentId,
  );
  const publicView = await publicCard(db, new Request(digital.url));
  assert.equal(publicView.status, 200);
  const html = await publicView.text();
  assert.ok(!html.includes(studentId) && !html.includes("JDK-"));
  assert.match(html, /Fecha de nacimiento/);
  assert.match(html, /Emergencias/);
  assert.ok(
    html.includes("A &amp; B") &&
      html.includes("&lt;test&gt;") &&
      html.includes("tel:+12025550101") &&
      html.includes("1 de enero de 2015"),
  );
  assert.doesNotMatch(html, /Tipo de sangre/);
  await sql(
    "UPDATE @medical SET card_visibility=512,blood_type='AB+' WHERE person_id=(SELECT person_id FROM @registration WHERE student_id=?)",
    studentId,
  );
  const restricted = await (
    await publicCard(db, new Request(digital.url))
  ).text();
  assert.match(restricted, /Tipo de sangre<\/dt><dd>AB\+/);
  assert.doesNotMatch(
    restricted,
    /tel:|A &amp; B|&lt;test&gt;|Fecha de nacimiento|1 de enero de 2015|Grado|Alergias|data:image|Condiciones médicas|Indicaciones de emergencia/,
  );
  assert.ok(!restricted.includes(digital.firstName));
  await sql(
    "UPDATE @medical SET card_visibility=511,blood_type=NULL,emergency_name=NULL,emergency_phone=NULL,allergies=NULL WHERE person_id=(SELECT person_id FROM @registration WHERE student_id=?)",
    studentId,
  );
  await assert.rejects(
    student.identification.rotateCard({ studentId, url: digital.url }),
  );
  await admin.identification.rotateCard({ studentId, url: digital.url });
  assert.equal((await publicCard(db, new Request(digital.url))).status, 404);
  await assert.rejects(
    admin.attendance.scanStudentId({
      classId,
      cardUrl: digital.url,
      method: "student_qr",
      idempotencyKey: "retired",
    }),
  );
  const fresh = await student.identification.getStudentCard({ studentId });
  await admin.attendance.scanStudentId({
    classId,
    cardUrl: fresh.url,
    method: "student_qr",
    idempotencyKey: "fresh",
  });
  const scan = { studentId, classId, method: "barcode", idempotencyKey: "one" };
  await Promise.all([
    admin.attendance.record({ studentId, classId, status: "present" }),
    admin.attendance.scanStudentId(scan),
  ]);
  assert.equal((await sql("SELECT * FROM @attendance")).results.length, 1);
  await assert.rejects(
    admin.attendance.scanStudentId({ ...scan, method: "student_qr" }),
  );
  await admin.attendance.scanStudentId({
    ...scan,
    method: "student_qr",
    idempotencyKey: "second",
  });
  await admin.attendance.record({ studentId, classId, status: "present" });
  await assert.rejects(
    admin.attendance.recordBulk({
      classId,
      marks: [
        { studentId, status: "present" },
        { studentId, status: "absent" },
      ],
    }),
  );
  assert.equal(
    (await admin.attendance.getSummary({ classId })).items[0].total,
    1,
  );
  await admin.attendance.correct({
    classId,
    studentId,
    status: "excused",
    revision: 1,
    reason: "Correction",
  });
  await assert.rejects(admin.attendance.scanStudentId(scan));
  const after = await event();
  assert.ok(after.revision > before.revision);
  assert.equal(after.items[0].status, "excused");
  await reader.cancel();
  await assert.rejects(
    admin.attendance.correct({
      classId,
      studentId,
      revision: 1,
      status: "absent",
      reason: "stale",
    }),
  );
  assert.equal(
    (await admin.attendance.getRevisions({ classId })).items.length,
    1,
  );
  await admin.attendance.finalize({ classId, markRemainingAbsent: false });
  assert.equal(
    (await admin.attendance.getRoster({ classId })).items[0].status,
    "excused",
  );
  assert.match(
    (await student.identification.getStudentCard({ studentId })).barcode,
    /svg/,
  );
  await assert.rejects(guardian.students.get({ studentId }));

  const contact = await admin.contacts.create({
    name: "Guardian",
    phone: "123",
  });
  await admin.guardians.link({
    studentId,
    contactId: contact.id,
    guardian: true,
    emergency: true,
    relationship: "parent",
  });
  await sql(
    "INSERT INTO @guardian_access SELECT 'guardian',person_id,(SELECT id FROM @contacts WHERE public_id=?) FROM @registration WHERE student_id=?",
    contact.id,
    studentId,
  );
  assert.equal(
    (await guardian.me.getAttendance({ studentId })).items[0].status,
    "excused",
  );
  await admin.guardians.unlink({ studentId, contactId: contact.id });
  await assert.rejects(guardian.me.getAttendance({ studentId }));
  const next = catalog[1];
  const req = await admin.requirements.create({
    rankId: next.id,
    name: "Kicks",
    unit: "level",
    level: 2,
  });
  const pendingGoals = (await student.me.getProgress({ studentId })).items;
  const readiness = () =>
    student.progress.getEligibility({ studentId, to: next.id });
  assert.equal((await readiness()).requirements[0].evaluated, false);
  assert.equal((await readiness()).nextExamDate, null);
  assert.equal(pendingGoals.length, 1);
  assert.equal(pendingGoals[0].requirementId, req.id);
  assert.equal(pendingGoals[0].level, null);
  await assert.rejects(guardian.me.getProgress({ studentId }));
  await admin.progress.recordEvaluation({
    studentId,
    requirementId: req.id,
    level: 0,
  });
  assert.equal((await readiness()).requirements[0].evaluated, true);
  assert.equal((await student.me.getProgress({ studentId })).items[0].level, 0);
  await admin.progress.recordEvaluation({
    studentId,
    requirementId: req.id,
    level: 2,
  });
  const eligibility = await student.progress.getEligibility({
    studentId,
    to: next.id,
  });
  assert.equal(eligibility.from, rank.id);
  assert.equal(eligibility.requirements[0].id, req.id);
  assert.equal(eligibility.eligible, false);
  assert.equal(eligibility.attendancePercent, null);
  await assert.rejects(
    admin.promotions.complete({
      studentId,
      from: rank.id,
      to: next.id,
      passed: true,
    }),
  );
  await admin.promotions.complete({
    studentId,
    from: rank.id,
    to: next.id,
    passed: false,
  });
  // Historical direct promotions still display and support correction.
  await sql(
    "INSERT INTO @rankPromotion(public_id,studentId,fromRank,toRank,success) SELECT lower(hex(randomblob(16))),person_id,p.currentRank,r.id,1 FROM @registration a JOIN @persons p ON a.person_id=p.id JOIN @ranks r ON r.code=? WHERE a.student_id=?",
    next.id,
    studentId,
  );
  assert.equal(
    (await student.students.get({ studentId })).currentRank,
    next.id,
  );
  const { execute } = await import("../workers/execution/index.ts");
  const { accept } = await import("../src/server/services/invitations.ts");
  const { serve } = await import("../src/server/services/files.ts");
  const { default: scheduler } = await import("../workers/scheduler/index.ts");
  const storage = new Map(),
    messages = [];
  const bucket = {
    put: async (k, v) => storage.set(k, v),
    get: async (k) =>
      storage.has(k) ? { arrayBuffer: async () => storage.get(k) } : null,
  };
  const env = {
    DB: client,
    INVITATION_SECRET: crypto.randomUUID(),
    BETTER_AUTH_SECRET: crypto.randomUUID(),
    BETTER_AUTH_URL: "http://localhost:3000",
    EMAIL: { send: async (msg) => messages.push(msg) },
    FROM: "test@example.com",
  };
  const ctx = {
    db,
    config: env,
    roles: ["admin"],
    userId: "admin",
    requestId: "test",
  };
  const adminClient = createRouterClient(
    createRouter(
      db,
      {
        api: {
          getSession: async () => ({
            user: { id: "admin", role: "admin", twoFactorEnabled: true },
          }),
        },
      },
      env,
    ),
    { context: { headers: new Headers() } },
  );
  const inv = await adminClient.accounts.invite({
    verified: true,
    email: "new@example.com",
    role: "admin",
  });
  const { from } = mailSettings("production", {});
  const delivery = {
    ...env,
    BETTER_AUTH_URL: "https://app.jidokwantkd.com",
    FROM: from,
  };
  assert.equal(messages.length, 0);
  await assert.rejects(
    execute({ ...delivery, INVITATION_SECRET: crypto.randomUUID() }, inv.id),
    /Invitation secret mismatch/,
  );
  assert.equal(messages.length, 0);
  await execute(delivery, inv.id);
  await execute(delivery, inv.id);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].from, from);
  assert.equal(messages[0].to, "new@example.com");
  assert.ok(messages[0].text.includes(delivery.BETTER_AUTH_URL + "/#invite="));
  const form = {
    token: messages[0].text.split("#invite=")[1],
    password: crypto.randomUUID(),
    name: "User",
  };
  await accept(ctx, form, new Headers());
  await assert.rejects(accept(ctx, form, new Headers()));
  assert.equal(
    (await sql("SELECT role FROM @user WHERE email=?", "new@example.com"))
      .results[0].role,
    "admin",
  );
  const { createApi } = await import("../src/api.ts");
  const rpc = createApi(db, env);
  const authRequest = async (path, data, cookie = "") =>
    rpc(
      new Request(env.BETTER_AUTH_URL + "/auth/" + path, {
        method: "POST",
        headers: {
          origin: env.BETTER_AUTH_URL,
          cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      }),
    );
  assert.equal(
    (await authRequest("request-password-reset", { email: "new@example.com" }))
      .status,
    200,
  );
  const [recovery] = (
    await sql(
      "SELECT id FROM @outbox_event WHERE kind='email.password-recovery'",
    )
  ).results;
  assert.equal(messages.length, 1);
  await execute(delivery, recovery.id);
  assert.equal(messages.length, 2);
  assert.equal(messages[1].from, from);
  assert.equal(messages[1].to, "new@example.com");
  assert.ok(messages[1].text.includes(delivery.BETTER_AUTH_URL + "/#reset="));
  const resetToken = messages.at(-1).text.split("#reset=")[1];
  const newPassword = crypto.randomUUID();
  assert.equal(
    (await authRequest("reset-password", { token: resetToken, newPassword }))
      .status,
    200,
  );
  const login = await authRequest("sign-in/email", {
    email: "new@example.com",
    password: newPassword,
  });
  assert.equal(login.status, 200);
  const cookies = login.headers
    .getSetCookie()
    .map((v) => v.split(";")[0])
    .join("; ");
  const setup = await authRequest(
    "two-factor/enable",
    { password: newPassword },
    cookies,
  );
  assert.equal(setup.status, 200);
  const { URI } = await import("otpauth");
  const { totpURI } = await setup.json();
  const code = URI.parse(totpURI).generate();
  const verify = await authRequest("two-factor/verify-totp", { code }, cookies);
  assert.equal(verify.status, 200);
  assert.equal(
    (
      await sql(
        "SELECT two_factor_enabled FROM @user WHERE email=?",
        "new@example.com",
      )
    ).results[0].two_factor_enabled,
    1,
  );
  const verifiedCookies =
    verify.headers
      .getSetCookie()
      .map((v) => v.split(";")[0])
      .join("; ") || cookies;
  for (const operation of [
    "groups/list",
    "students/list",
    "classes/list",
    "schedules/list",
    "settings/get",
    "reports/dashboard",
    "reports/attendance",
  ]) {
    const response = await rpc(
      new Request(env.BETTER_AUTH_URL + "/rpc/v1/" + operation, {
        method: "POST",
        headers: {
          origin: env.BETTER_AUTH_URL,
          cookie: verifiedCookies,
          "content-type": "application/json",
        },
        body: JSON.stringify({ json: {} }),
      }),
    );
    assert.equal(response.status, 200, operation);
    const { json } = await response.json();
    if (operation.endsWith("/list")) {
      assert.ok(Array.isArray(json.items));
      assert.ok("nextCursor" in json);
    }
  }
  // Account activation must establish a relationship, even for an existing login.
  const pending = async (input) => {
    const row = await adminClient.accounts.invite({
      verified: true,
      ...input,
    });
    await execute(env, row.id);
    return messages.at(-1).text.split("#invite=")[1];
  };
  await admin.guardians.link({
    studentId,
    contactId: contact.id,
    guardian: true,
    emergency: false,
    relationship: "Parent",
  });
  const familyInvite = {
    studentId,
    contactId: contact.id,
    role: "guardian",
    email: "parent@example.com",
  };
  const parentPassword = crypto.randomUUID();
  const parentToken = await pending(familyInvite);
  await assert.rejects(accept(ctx, { token: parentToken }, new Headers()));
  await accept(
    ctx,
    { token: parentToken, password: parentPassword, name: "Parent" },
    new Headers(),
  );
  const [parent] = (
    await sql("SELECT id FROM @user WHERE email=?", familyInvite.email)
  ).results;
  const parentApi = api("guardian", parent.id);
  assert.equal((await parentApi.me.getStudents({})).items.length, 1);
  const superseded = await adminClient.accounts.invite({
    ...familyInvite,
    verified: true,
  });
  await admin.guardians.revokeAccess({ userId: parent.id, studentId });
  assert.equal(
    (await sql("SELECT state FROM @invitation WHERE id=?", superseded.id))
      .results[0].state,
    "revoked",
  );
  await assert.rejects(adminClient.accounts.resendInvitation(superseded));
  assert.equal((await parentApi.me.getStudents({})).items.length, 0);
  const parentLogin = await authRequest("sign-in/email", {
    email: familyInvite.email,
    password: parentPassword,
  });
  const cookie = parentLogin.headers
    .getSetCookie()
    .map((v) => v.split(";")[0])
    .join("; ");
  const repeat = { token: await pending(familyInvite) };
  await assert.rejects(accept(ctx, repeat, new Headers()));
  await accept(ctx, repeat, new Headers({ cookie }));
  assert.equal((await parentApi.me.getStudents({})).items.length, 1);
  const { studentId: second } = await admin.students.create({
    ...profile,
    firstName: "Second",
  });
  const studentToken = await pending({
    role: "student",
    email: "secondary@example.com",
    studentId: second,
  });
  await accept(
    ctx,
    { token: studentToken, password: crypto.randomUUID(), name: "Second" },
    new Headers(),
  );
  const [secondRow] = (
    await sql("SELECT user_id FROM @persons WHERE firstName=?", "Second")
  ).results;
  assert.ok(secondRow.user_id);
  assert.equal(
    (await api("student", secondRow.user_id).me.getStudents({})).items[0]
      .studentId,
    second,
  );
  await assert.rejects(
    api("student", secondRow.user_id).students.get({ studentId }),
  );
  const invalid = await pending({
    role: "admin",
    email: "expired@example.com",
  });
  await sql(
    "UPDATE @invitation SET expires=0 WHERE email=?",
    "expired@example.com",
  );
  await assert.rejects(accept(ctx, { ...form, token: invalid }, new Headers()));
  await admin.attendance.correct({
    classId,
    studentId,
    status: "present",
    reason: "Verified roster",
    revision: 2,
  });
  await sql(
    "UPDATE @classSession SET start_time=1,end_time=2 WHERE public_id=?",
    classId,
  );
  await assert.rejects(
    admin.attendance.correct({
      classId,
      studentId,
      status: "absent",
      reason: "Expired",
      revision: 3,
    }),
  );
  const schedule = await admin.schedules.create({
    groupId: group.id,
    minute: 30,
    weekday: 2,
    duration: 60,
    start: "2024-01-01",
  });
  await admin.schedules.generate({ id: schedule.id });
  await admin.schedules.generate({ id: schedule.id });
  assert.ok(
    (
      await sql(
        "SELECT * FROM @classSession WHERE schedule_id=(SELECT id FROM @schedule WHERE public_id=?)",
        schedule.id,
      )
    ).results.length >= 4,
  );
  const weekly = {
    groupId: group.id,
    minute: 230,
    duration: 30,
    start: "2024-01-01",
    weekdays: [5, 1, 3],
  };
  await assert.rejects(admin.schedules.create({ ...weekly, weekdays: [1, 1] }));
  const multi = await admin.schedules.create(weekly);
  assert.deepEqual(
    (await admin.schedules.get({ id: multi.id })).weekdays,
    [1, 3, 5],
  );
  const rename = { id: multi.id, previousName: null, name: "Tarde especial" };
  await assert.rejects(student.schedules.update(rename));
  await admin.schedules.update(rename);
  await assert.rejects(admin.schedules.update({ ...rename, name: "Stale" }));
  assert.equal(
    (await sql("SELECT name FROM @schedule WHERE public_id=?", multi.id))
      .results[0].name,
    rename.name,
  );
  assert.equal(
    (await admin.schedules.list({ search: "especial" })).items[0].name,
    rename.name,
  );
  await admin.schedules.update({
    id: multi.id,
    previousName: rename.name,
    name: null,
  });
  assert.equal((await admin.schedules.get({ id: multi.id })).name, null);
  const summary = (await admin.groups.list({})).items.find(
    (g) => g.id === group.id,
  );
  assert.ok(summary.studentCount > 0);
  assert.ok(summary.slots.some((s) => s.days.join() === "1,3,5"));
  for (let i = 0; i < 2; i++) await admin.schedules.generate({ id: multi.id });
  const times = (
    await sql(
      "SELECT start_time FROM @classSession WHERE schedule_id=(SELECT id FROM @schedule WHERE public_id=?)",
      multi.id,
    )
  ).results.map((r) => r.start_time);
  assert.ok(times.length >= 12 && times.length <= 14);
  assert.equal(new Set(times).size, times.length);
  assert.deepEqual(
    [...new Set(times.map((t) => new Date(t - 21600000).getUTCDay()))].sort(),
    [1, 3, 5],
  );
  // Exercise public references on both direct and nested responses.
  assert.equal((await admin.classes.get({ classId })).state, "completed");
  assert.equal(
    (await admin.schedules.get({ id: schedule.id })).groupId,
    group.id,
  );
  assert.equal((await admin.ranks.get({ id: rank.id })).nextRankId, next.id);
  assert.equal((await admin.requirements.get({ id: req.id })).rankId, next.id);
  assert.equal((await admin.contacts.get({ id: contact.id })).name, "Guardian");
  assert.equal(
    (await admin.enrollment.getHistory({ studentId })).items[0].groupId,
    group.id,
  );
  assert.equal(
    (await admin.progress.getHistory({ studentId })).items[0].requirementId,
    req.id,
  );
  assert.equal(
    (await admin.promotions.list({ studentId })).items[0].fromRank,
    rank.id,
  );
  assert.equal(
    (await student.me.getPromotions({ studentId })).items[0].fromRank,
    rank.id,
  );
  assert.equal(
    (await student.me.getProgress({ studentId })).items[0].requirementId,
    req.id,
  );
  const jobs = [];
  await scheduler.scheduled(
    { scheduledTime: Date.now() },
    { DB: client, JOBS: { send: async (j) => jobs.push(j) } },
  );
  for (const j of jobs) await execute(env, j.id);
  assert.equal(storage.size, 0);
  // Noon in Managua, outside both recurring early-morning schedules.
  const later = new Date(Date.now() + 7 * 86400000).setUTCHours(18, 0, 0, 0);
  const { id: bulkClass } = await admin.classes.create({
    groups: [group.id],
    start: later,
    end: later + 3600000,
  });
  await admin.students.importBulk({
    idempotencyKey: "roster-seed",
    students: Array.from({ length: 49 }, (_, x) => ({
      ...profile,
      firstName: "Bulk",
      lastName: String(x),
    })),
  });
  await sql(
    "INSERT INTO @personGroup(personId,groupId) SELECT id,(SELECT id FROM @groups WHERE public_id=?) FROM @persons WHERE firstName='Bulk'",
    group.id,
  );
  {
    const key = "ae".repeat(16);
    const start = Date.now() - 600000;
    await sql(
      "INSERT INTO @classSession(public_id,start_time,end_time,state) VALUES(?,?,?,'active')",
      key,
      start,
      start + 3600000,
    );
    await sql(
      "INSERT INTO @class_roster(session_id,person_id) SELECT s.id,r.person_id FROM @classSession s,@registration r WHERE s.public_id=? AND r.student_id=?",
      key,
      studentId,
    );
    const lateScan = {
      classId: key,
      studentId,
      method: "barcode",
      idempotencyKey: "late-scan",
    };
    assert.equal(
      (await admin.attendance.scanStudentId(lateScan)).status,
      "late",
    );
    assert.equal(
      (await admin.attendance.getRoster({ classId: key })).items[0].status,
      "late",
    );
    assert.equal(
      (await admin.attendance.getSummary({ classId: key })).items[0].status,
      "late",
    );
    await admin.settings.update({ config: { ...config, lateMinutes: 15 } });
    assert.equal(
      (await admin.attendance.scanStudentId(lateScan)).status,
      "late",
    );
    await admin.settings.update({ config });
    await admin.attendance.correct({
      classId: key,
      studentId,
      status: "present",
      revision: 1,
      reason: "Test",
    });
    assert.equal(
      (await admin.attendance.getRoster({ classId: key })).items[0].status,
      "present",
    );
    await admin.attendance.correct({
      classId: key,
      studentId,
      status: "late",
      revision: 2,
      reason: "Test",
    });
    await sql(
      "UPDATE @classSession SET end_time=? WHERE public_id=?",
      Date.now() + 300000,
      key,
    );
    await assert.rejects(admin.attendance.scanStudentId(lateScan));
    await admin.attendance.finalize({
      classId: key,
      markRemainingAbsent: false,
    });
  }
  const preview = await admin.attendance.getRoster({ classId: bulkClass });
  assert.equal(preview.items.length, 50);
  assert.ok(preview.items.every((r) => r.status === null));
  assert.equal(
    (
      await sql(
        "SELECT * FROM @class_roster WHERE session_id=(SELECT id FROM @classSession WHERE public_id=?)",
        bulkClass,
      )
    ).results.length,
    0,
  );
  await admin.classes.start({ classId: bulkClass });
  const { items: roster } = await admin.attendance.getRoster({
    classId: bulkClass,
  });
  assert.equal(roster.length, 50);
  assert.deepEqual(
    roster.map((r) => r.studentId).sort(),
    preview.items.map((r) => r.studentId).sort(),
  );
  await assert.rejects(
    admin.attendance.finalize({
      classId: bulkClass,
      markRemainingAbsent: false,
    }),
  );
  const marks = roster.map(({ studentId }) => ({
    studentId,
    status: "present",
  }));
  assert.equal(
    (await admin.attendance.recordBulk({ classId: bulkClass, marks })).count,
    50,
  );
  await admin.attendance.finalize({
    classId: bulkClass,
    markRemainingAbsent: true,
  });
  await assert.rejects(
    admin.attendance.record({ classId: bulkClass, ...marks[0] }),
  );
  assert.equal(
    (
      await sql(
        "SELECT count(*) n FROM @attendance a JOIN @classSession s ON s.id=a.session_id WHERE s.public_id=?",
        bulkClass,
      )
    ).results[0].n,
    roster.length,
  );
  assert.equal((await sql("PRAGMA foreign_key_check")).results.length, 0);
  {
    const start = Date.UTC(2020, 0, 1, 12),
      end = start + 3600000;
    const tick = (scheduledTime) =>
      scheduler.scheduled(
        { scheduledTime },
        { DB: client, JOBS: { send: async () => {} } },
      );
    const key = "cd".repeat(16);
    await sql(
      "INSERT INTO @classSession(public_id,start_time,end_time,state) VALUES(?,?,?,'scheduled')",
      key,
      start,
      end,
    );
    await sql(
      "INSERT INTO @classSessionGroup(session_id,group_id) SELECT s.id,g.id FROM @classSession s,@groups g WHERE s.public_id=? AND g.public_id=?",
      key,
      group.id,
    );
    const state = async () =>
      (await sql("SELECT state FROM @classSession WHERE public_id=?", key))
        .results[0].state;
    await sql(
      "INSERT INTO @absence_request(session_id,person_id,reason,requested_by,requested_at) SELECT s.id,r.person_id,'Travel','student',? FROM @classSession s,@registration r WHERE s.public_id=? AND r.student_id=?",
      start - 1,
      key,
      studentId,
    );
    await tick(start - 360000);
    assert.equal(await state(), "scheduled");
    await tick(start - 300000);
    assert.equal(await state(), "active");
    await tick(start);
    assert.equal(await state(), "active");
    await sql(
      "INSERT INTO @attendance(session_id,person_id,status,recorded_by) SELECT cr.session_id,cr.person_id,'present','admin' FROM @class_roster cr JOIN @classSession s ON s.id=cr.session_id JOIN @registration r ON r.person_id=cr.person_id WHERE s.public_id=? AND r.student_id<>? LIMIT 1",
      key,
      studentId,
    );
    await tick(end);
    await tick(end);
    assert.equal(await state(), "completed");
    const counts = async () =>
      (
        await sql(
          "SELECT status,count(*) n FROM @attendance a JOIN @classSession s ON s.id=a.session_id WHERE s.public_id=? GROUP BY status ORDER BY status",
          key,
        )
      ).results;
    assert.deepEqual(await counts(), [
      { status: "absent", n: 48 },
      { status: "present", n: 1 },
    ]);
    await admin.attendance.reviewAbsence({
      classId: key,
      studentId,
      approve: true,
    });
    assert.deepEqual(await counts(), [
      { status: "absent", n: 48 },
      { status: "excused", n: 1 },
      { status: "present", n: 1 },
    ]);
  }
  await management({
    admin,

    student,
    api,
    sql,
    studentId,
    group,
    rank,
    next,
    profile,
    schedule,
    contact,
    req,
    classId,
    parentApi,
  });
  await examinations({
    admin,

    api,
    student,
    sql,
    studentId,
    ctx,
    bucket,
    serve,
    execute,
    env,
    messages,
    profile,
    rank,
    next,
    req,
    scheduler,
    client,
  });
  await milestones({
    admin,
    student,
    api,
    sql,
    studentId,
    req,
    scheduler,
    client,
    env,
    execute,
    group,
  });
  await twoCyclePromotion({ admin, profile, sql });
  assert.deepEqual(
    operations.filter((op) => !covered.has(op)),
    [],
    "Each school operation must succeed at least once",
  );
  assert.equal((await sql("PRAGMA foreign_key_check")).results.length, 0);
  const { PDFDocument } = await import("pdf-lib");
  const { cardAssets } = await import("../scripts/card-assets.ts");
  const { extractText } = await import("unpdf");
  await sql(
    "UPDATE @persons SET currentRank=(SELECT id FROM @ranks WHERE code='GUP_1') WHERE user_id='student'",
  );
  await sql(
    "INSERT INTO @rankRequirement(public_id,rankId,name,levelNeeded,unit) SELECT lower(hex(randomblob(16))),id,'Taegeuk 8 · Pal Jang',8,'level' FROM @ranks WHERE code IN ('DAN_1','POOM_1')",
  );
  const { curriculum } = await import("../scripts/shinsa.mjs");
  await sql(curriculum);
  assert.equal((await sql(curriculum)).results.length, 0);
  assert.equal(
    (
      await sql(
        "SELECT count(*) n FROM @rankRequirement q JOIN @ranks r ON r.id=q.rankId WHERE r.code='DAN_1'",
      )
    ).results[0].n,
    22,
  );
  assert.equal(
    (
      await sql(
        "SELECT count(*) n FROM @rankRequirement q JOIN @ranks r ON r.id=q.rankId WHERE r.code='GUP_8' AND q.name='Taegeuk 1 · Il Jang'",
      )
    ).results[0].n,
    1,
  );
  const sharedGoals = (
    await student.me.getProgress({ studentId })
  ).items.filter((r) => r.name === "Taegeuk 8 · Pal Jang");
  assert.equal(sharedGoals.length, 1);
  assert.equal(sharedGoals[0].level, null);
  assert.match(sharedGoals[0].belts, /Poom/);
  assert.match(sharedGoals[0].belts, /Dan/);
  await sql(
    "UPDATE @persons SET currentRank=(SELECT id FROM @ranks WHERE code='GUP_4') WHERE user_id='student'",
  );
  await sql(
    "UPDATE @persons SET birthDate=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?)",
    "2012-02-29",
    studentId,
  );
  const cardUrl = env.BETTER_AUTH_URL + "/files/card/" + studentId;
  const getCard = (suffix, viewer = ctx) =>
    serve(viewer, bucket, new Request(cardUrl + suffix), cardAssets);
  await assert.rejects(getCard("?format=unknown"), { code: "BAD_REQUEST" });
  await assert.rejects(
    getCard("?format=letter", {
      ...ctx,
      roles: ["student"],
      userId: "unlinked",
    }),
  );
  for (const role of ["guardian", "student"])
    await assert.rejects(
      getCard("?format=card", { ...ctx, roles: [role], userId: role }),
      { code: "FORBIDDEN" },
    );
  const mm = 72 / 25.4;
  for (const [suffix, width, height] of [
    ["", 85.6 * mm, 53.98 * mm],
    ["?format=bleed", 91.6 * mm, 59.98 * mm],
    ["?format=letter", 612, 792],
    ["?format=a4", 595.28, 841.89],
  ]) {
    const card = await getCard(suffix);
    assert.equal(card.headers.get("Content-Type"), "application/pdf");
    assert.equal(card.headers.get("Cache-Control"), "private, no-store");
    const bytes = await card.arrayBuffer();
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 2);
    const {
      text: [front, back],
    } = await extractText(new Uint8Array(bytes));
    assert.match(front, /Fecha de nacimiento 29\/02\/2012/);
    assert.match(front, /Azul.*4\.\s*º\s*Gup/);
    assert.match(back, /Fecha de emisión/);
    assert.ok(back.includes(config.phone));
    assert.ok(!back.includes("29/02/2012"));
    assert.ok(front.includes(studentId) && back.includes(studentId));
    assert.doesNotMatch(
      front + back,
      /vencimiento|fecha de ingreso|firma|federaci/i,
    );
    for (const page of pdf.getPages()) {
      assert.ok(Math.abs(page.getWidth() - width) < 0.01);
      assert.ok(Math.abs(page.getHeight() - height) < 0.01);
      if (suffix === "?format=bleed") {
        const trim = page.getTrimBox();
        assert.ok(
          Math.abs(trim.x - 3 * mm) < 0.01 && Math.abs(trim.y - 3 * mm) < 0.01,
        );
        assert.ok(
          Math.abs(trim.width - 85.6 * mm) < 0.01 &&
            Math.abs(trim.height - 53.98 * mm) < 0.01,
        );
      }
    }
  }
});
