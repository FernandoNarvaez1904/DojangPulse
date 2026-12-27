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
    coach = api("coach"),
    student = api("student"),
    guardian = api("guardian");
  for (const id of ["coach", "student", "guardian"])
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
    currency: "NIO",
    precision: 2,
    billingDay: 31,
    graceDays: 3,
    firstMonth: "full",
    receiptPrefix: "REC",
    adultAge: 18,
    correctionHours: 12,
    address: "School",
    phone: "123",
  };
  await admin.settings.initialize({ config });
  const profile = {
    firstName: "Test",
    lastName: "Student",
    birthDate: "2015-01-01",
    rankId: rank.id,
  };
  await assert.rejects(admin.students.create(profile), { code: "BAD_REQUEST" });
  const { studentId } = await admin.students.create({
    ...profile,
    membership: { plan: "Monthly", fee: 1000, start: "2026-01-01" },
  });
  const member = (await admin.memberships.list({ studentId })).items[0];
  assert.equal(member.plan, "Monthly");
  const { studentId: teacher } = await admin.instructors.create({
    ...profile,
    firstName: "Coach",
  });
  await sql(
    "UPDATE @persons SET user_id=CASE WHEN isCoach THEN ? ELSE ? END",
    "coach",
    "student",
  );
  const group = await admin.groups.create({ name: "Test" });
  await admin.enrollment.create({ studentId, groupId: group.id });
  const { id: classId } = await admin.classes.create({
    start: Date.now(),
    end: Date.now() + 3600000,
    coachId: teacher,
    groups: [group.id],
  });
  await assert.rejects(api("coach", "stranger").classes.start({ classId }));
  await coach.classes.start({ classId });

  const { attendanceStream } = await import("../src/server/api/stream.ts");
  const openStream = (role, userId = role) =>
    attendanceStream(
      new Request(
        "http://localhost/rpc/v1/attendance/stream?classId=" + classId,
      ),
      async () => ({ roles: [role], userId, db }),
    );
  await assert.rejects(openStream("coach", "stranger"));
  await assert.rejects(openStream("guardian"));
  const stream = await openStream("coach");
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
  const publicView = await publicCard(db, new Request(digital.url));
  assert.equal(publicView.status, 200);
  const html = await publicView.text();
  assert.ok(!html.includes(studentId) && !html.includes(profile.birthDate));
  await assert.rejects(
    student.identification.rotateCard({ studentId, url: digital.url }),
  );
  await admin.identification.rotateCard({ studentId, url: digital.url });
  assert.equal((await publicCard(db, new Request(digital.url))).status, 404);
  await assert.rejects(
    coach.attendance.scanStudentId({
      classId,
      cardUrl: digital.url,
      method: "student_qr",
      idempotencyKey: "retired",
    }),
  );
  const fresh = await student.identification.getStudentCard({ studentId });
  await coach.attendance.scanStudentId({
    classId,
    cardUrl: fresh.url,
    method: "student_qr",
    idempotencyKey: "fresh",
  });
  const scan = { studentId, classId, method: "barcode", idempotencyKey: "one" };
  await Promise.all([
    coach.attendance.record({ studentId, classId, status: "present" }),
    coach.attendance.scanStudentId(scan),
  ]);
  assert.equal((await sql("SELECT * FROM @attendance")).results.length, 1);
  await assert.rejects(
    coach.attendance.scanStudentId({ ...scan, method: "student_qr" }),
  );
  await coach.attendance.scanStudentId({
    ...scan,
    method: "student_qr",
    idempotencyKey: "second",
  });
  await coach.attendance.record({ studentId, classId, status: "present" });
  await assert.rejects(
    coach.attendance.recordBulk({
      classId,
      marks: [
        { studentId, status: "present" },
        { studentId, status: "absent" },
      ],
    }),
  );
  assert.equal(
    (await coach.attendance.getSummary({ classId })).items[0].total,
    1,
  );
  await coach.attendance.correct({
    classId,
    studentId,
    status: "excused",
    revision: 1,
    reason: "Correction",
  });
  await assert.rejects(coach.attendance.scanStudentId(scan));
  const after = await event();
  assert.ok(after.revision > before.revision);
  assert.equal(after.items[0].status, "excused");
  await sql(
    "INSERT INTO @permission_grant(user_id,permission) VALUES('coach','deny:attendance.getRoster')",
  );
  assert.equal((await reader.read()).done, true);
  await assert.rejects(openStream("coach"), { code: "FORBIDDEN" });
  await sql("DELETE FROM @permission_grant WHERE user_id='coach'");
  await reader.cancel();
  await assert.rejects(
    coach.attendance.correct({
      classId,
      studentId,
      revision: 1,
      status: "absent",
      reason: "stale",
    }),
  );
  assert.equal(
    (await coach.attendance.getRevisions({ classId })).items.length,
    1,
  );
  await coach.attendance.finalize({ classId, markRemainingAbsent: false });
  assert.equal(
    (await coach.attendance.getRoster({ classId })).items[0].status,
    "excused",
  );
  assert.match(
    (await student.identification.getStudentCard({ studentId })).barcode,
    /svg/,
  );
  await assert.rejects(guardian.students.get({ studentId }));

  const generate = () =>
    admin.fees.generate({ membershipId: member.id, period: "2026-02" });
  const fee = await generate();
  assert.deepEqual(await generate(), null);
  const requestPayment = {
    feeId: fee.id,
    amount: 700,
    method: "cash",
    idempotencyKey: "test1",
  };
  const [a, b] = await Promise.all([
    admin.payments.record(requestPayment),
    admin.payments.record(requestPayment),
  ]);
  assert.deepEqual(a, b);
  await assert.rejects(
    admin.payments.record({ ...requestPayment, idempotencyKey: "second" }),
  );
  const reverse = {
    paymentId: a.paymentId,
    idempotencyKey: "reversal",
    amount: 500,
    reason: "wrong amount",
  };
  await assert.rejects(coach.payments.reverse(reverse));
  await admin.payments.reverse(reverse);
  await admin.payments.reverse(reverse);
  await assert.rejects(
    admin.payments.reverse({ ...reverse, idempotencyKey: "over" }),
  );
  await assert.rejects(admin.payments.reverse({ ...reverse, amount: 1 }));
  const delta = {
    feeId: fee.id,
    delta: -10,
    reason: "credit",
    idempotencyKey: "credit",
  };
  await admin.fees.adjust(delta);
  await admin.fees.adjust(delta);
  await admin.fees.adjust({ ...delta, delta: 10, idempotencyKey: "debit" });
  await assert.rejects(coach.fees.adjust(delta));
  await assert.rejects(
    admin.payments.record({ ...requestPayment, amount: 600 }),
  );
  assert.deepEqual(await admin.payments.record(requestPayment), a);

  assert.equal(
    (await admin.billing.getStudentBalance({ studentId })).items[0].outstanding,
    800,
  );
  await assert.rejects(student.billing.getStudentBalance({ studentId }));
  await admin.payments.record({
    ...requestPayment,
    idempotencyKey: "final",
    amount: 800,
  });
  assert.equal(
    (await admin.billing.getStudentBalance({ studentId })).items[0].outstanding,
    0,
  );
  assert.equal(
    (await admin.receipts.get({ studentId, receiptId: a.receiptId })).balance,
    300,
  );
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
  assert.equal((await guardian.receipts.list({ studentId })).items.length, 2);
  assert.equal(
    (await guardian.me.getAttendance({ studentId })).items[0].status,
    "excused",
  );
  await admin.guardians.unlink({ studentId, contactId: contact.id });
  await assert.rejects(guardian.receipts.list({ studentId }));
  await admin.memberships.pause({ id: member.id });
  assert.deepEqual(await generate(), null);
  await admin.memberships.resume({ id: member.id });
  await admin.settings.update({ config: { ...config, firstMonth: "next" } });
  const part = await admin.memberships.create({
    studentId,
    plan: "Partial",
    start: "2026-02-15",
    end: "2026-02-28",
    fee: 1000,
  });
  const partial = (period) =>
    admin.fees.generate({ membershipId: part.id, period });
  for (const month of ["2026-01", "2026-02", "2026-03"])
    assert.deepEqual(await partial(month), null);
  await admin.settings.update({
    config: { ...config, firstMonth: "prorated" },
  });
  assert.equal((await partial("2026-02")).amountMinor, 500);
  await admin.settings.update({ config });
  const next = catalog[1];
  const req = await admin.requirements.create({
    rankId: next.id,
    name: "Kicks",
    unit: "level",
    level: 2,
  });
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
  assert.equal(eligibility.eligible, true);
  await admin.promotions.complete({
    studentId,
    coachId: teacher,
    from: rank.id,
    to: next.id,
    passed: true,
  });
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
    PRIVATE_FILES: bucket,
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
    "fees/getOutstanding",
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
    membership: { plan: "Monthly", fee: 1000, start: "2026-01-01" },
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
  await coach.attendance.correct({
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
    coach.attendance.correct({
      classId,
      studentId,
      status: "absent",
      reason: "Expired",
      revision: 3,
    }),
  );
  const schedule = await admin.schedules.create({
    coachId: teacher,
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
  // Exercise public references on both direct and nested responses.
  assert.equal((await coach.classes.get({ classId })).coachId, teacher);
  assert.equal(
    (await admin.schedules.get({ id: schedule.id })).groupId,
    group.id,
  );
  assert.equal((await admin.ranks.get({ id: rank.id })).nextRankId, next.id);
  assert.equal((await admin.requirements.get({ id: req.id })).rankId, next.id);
  assert.equal(
    (await admin.memberships.get({ id: member.id })).studentId,
    studentId,
  );
  assert.equal((await admin.fees.get({ id: fee.id })).membershipId, member.id);
  assert.equal((await admin.payments.get({ id: a.paymentId })).feeId, fee.id);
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
    (await admin.promotions.list({ studentId })).items[0].coachId,
    teacher,
  );
  assert.equal(
    (await student.me.getPromotions({ studentId })).items[0].fromRank,
    rank.id,
  );
  assert.equal(
    (await student.me.getProgress({ studentId })).items[0].requirementId,
    req.id,
  );
  assert.equal(
    (await admin.billing.getStatement({ studentId })).items[0].membershipId,
    member.id,
  );
  const jobs = [];
  await scheduler.scheduled(
    { scheduledTime: Date.now() },
    { DB: client, JOBS: { send: async (j) => jobs.push(j) } },
  );
  for (const j of jobs) await execute(env, j.id);
  assert.equal(storage.size, 2);
  const receipt = await serve(
    ctx,
    bucket,
    new Request(
      env.BETTER_AUTH_URL + "/files/receipt/" + studentId + "/" + a.receiptId,
    ),
  );
  assert.equal(receipt.status, 200);
  const later = Date.now() + 7 * 86400000 + 6 * 3600000;
  const { id: bulkClass } = await admin.classes.create({
    coachId: teacher,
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
      membership: { plan: "Regular", fee: 1000, start: "2099-01-01" },
    })),
  });
  await sql(
    "UPDATE @membership SET paused=1 WHERE person_id IN (SELECT id FROM @persons WHERE firstName='Bulk')",
  );
  await sql(
    "INSERT INTO @personGroup(personId,groupId) SELECT id,(SELECT id FROM @groups WHERE public_id=?) FROM @persons WHERE firstName='Bulk'",
    group.id,
  );
  await coach.classes.start({ classId: bulkClass });
  const { items: roster } = await coach.attendance.getRoster({
    classId: bulkClass,
  });
  assert.equal(roster.length, 50);
  await assert.rejects(
    coach.attendance.finalize({
      classId: bulkClass,
      markRemainingAbsent: false,
    }),
  );
  const marks = roster.map(({ studentId }) => ({
    studentId,
    status: "present",
  }));
  assert.equal(
    (await coach.attendance.recordBulk({ classId: bulkClass, marks })).count,
    50,
  );
  await coach.attendance.finalize({
    classId: bulkClass,
    markRemainingAbsent: true,
  });
  await assert.rejects(
    coach.attendance.record({ classId: bulkClass, ...marks[0] }),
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
  await management({
    admin,

    student,
    coach,
    api,
    sql,
    studentId,
    teacher,
    group,
    rank,
    next,
    profile,
    member,
    part,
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
    coach,
    sql,
    studentId,
    teacher,
    member,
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
    teacher,
    group,
    coach,
  });
  await twoCyclePromotion({ admin, teacher, profile, sql });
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
  for (const role of ["guardian", "student", "coach"])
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
