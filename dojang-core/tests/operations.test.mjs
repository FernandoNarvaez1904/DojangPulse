import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { openDatabase } from "../src/server/db/index.ts";
import { createRouter } from "../src/server/router.ts";
import { createRouterClient } from "@orpc/server";

test("School lifecycle and permission boundaries", async (t) => {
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
        { CLASS_QR_SECRET: "X".repeat(32) },
      ),
      { context: { headers: new Headers() } },
    );
  }
  const admin = api("admin"),
    coach = api("coach"),
    student = api("student"),
    staff = api("staff"),
    guardian = api("guardian");
  for (const id of ["coach", "student", "guardian"])
    await sql(
      "INSERT INTO @user(id,name,email) VALUES(?,?,?)",
      id,
      id,
      id + "@test.invalid",
    );
  const [rank] = await admin.ranks.create({ name: "White" });
  const profile = {
    firstName: "Test",
    lastName: "Student",
    birthDate: "2015-01-01",
    rankId: rank.id,
  };
  const { student_id: studentId } = await staff.students.create(profile);
  const { student_id: teacher } = await admin.instructors.create({
    ...profile,
    firstName: "Coach",
  });
  await sql(
    "UPDATE @persons SET user_id=CASE WHEN isCoach THEN ? ELSE ? END",
    "coach",
    "student",
  );
  const group = await admin.groups.create({ name: "Test" });
  await staff.enrollment.create({ studentId, groupId: group.id });
  const { public_id: classId } = await staff.classes.create({
    start: Date.now(),
    end: Date.now() + 3600000,
    coach: teacher,
    groups: [group.id],
  });
  await assert.rejects(api("coach", "stranger").classes.start({ classId }));
  await coach.classes.start({ classId });
  await coach.attendance.openWindow({ classId });
  if (Date.now() % 30000 > 29000) await new Promise((r) => setTimeout(r, 1050));
  const { token } = await coach.attendance.getClassQr({ classId });
  const request = { classToken: token, idempotencyKey: "test" };
  await assert.rejects(guardian.attendance.selfCheckIn(request));
  await assert.rejects(
    student.attendance.selfCheckIn({
      ...request,
      classToken: token.replace(/^./, "Z"),
    }),
  );
  await assert.rejects(
    student.attendance.selfCheckIn({
      ...request,
      classToken: token.replace(/\.\d+\./, ".1."),
    }),
  );
  const scan = { studentId, classId, method: "barcode", idempotencyKey: "one" };
  await Promise.all([
    student.attendance.selfCheckIn(request),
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
  assert.equal((await coach.attendance.getSummary({ classId }))[0].total, 1);
  await coach.attendance.correct({
    classId,
    studentId,
    status: "excused",
    revision: 1,
    reason: "Correction",
  });
  await assert.rejects(coach.attendance.scanStudentId(scan));
  await coach.attendance.closeWindow({ classId });
  await assert.rejects(student.attendance.selfCheckIn(request));
  await assert.rejects(coach.attendance.getClassQr({ classId }));
  await assert.rejects(
    coach.attendance.correct({
      classId,
      studentId,
      revision: 1,
      status: "absent",
      reason: "stale",
    }),
  );
  assert.equal((await coach.attendance.getRevisions({ classId })).length, 1);
  await coach.attendance.finalize({ classId, markRemainingAbsent: false });
  assert.equal(
    (await coach.attendance.getRoster({ classId }))[0].status,
    "excused",
  );
  assert.match(
    (await student.identification.getStudentCard({ studentId })).barcode,
    /svg/,
  );
  await assert.rejects(guardian.students.get({ studentId }));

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
  const [member] = await staff.memberships.create({
    studentId,
    plan: "Monthly",
    fee: 1000,
    start: "2026-01-01",
  });
  const generate = () =>
    admin.fees.generate({ membershipId: member.id, period: "2026-02" });
  const [fee] = await generate();
  assert.deepEqual(await generate(), []);
  const requestPayment = {
    feeId: fee.id,
    amount: 700,
    method: "cash",
    idempotencyKey: "test1",
  };
  const [a, b] = await Promise.all([
    staff.payments.record(requestPayment),
    staff.payments.record(requestPayment),
  ]);
  assert.deepEqual(a, b);
  await assert.rejects(
    staff.payments.record({ ...requestPayment, idempotencyKey: "second" }),
  );
  const reverse = {
    paymentId: a.paymentId,
    idempotencyKey: "reversal",
    amount: 500,
    reason: "wrong amount",
  };
  await assert.rejects(staff.payments.reverse(reverse));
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
  await assert.rejects(staff.fees.adjust(delta));
  await assert.rejects(
    staff.payments.record({ ...requestPayment, amount: 600 }),
  );
  assert.deepEqual(await staff.payments.record(requestPayment), a);

  assert.equal(
    (await admin.billing.getStudentBalance({ studentId }))[0].outstanding,
    800,
  );
  await assert.rejects(student.billing.getStudentBalance({ studentId }));
  await staff.payments.record({
    ...requestPayment,
    idempotencyKey: "final",
    amount: 800,
  });
  assert.equal(
    (await staff.billing.getStudentBalance({ studentId }))[0].outstanding,
    0,
  );
  assert.equal(
    (await admin.receipts.get({ studentId, receiptId: a.receiptId })).balance,
    300,
  );
  const [contact] = await admin.contacts.create({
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
    "INSERT INTO @guardian_access SELECT 'guardian',person_id,? FROM @registration WHERE student_id=?",
    contact.id,
    studentId,
  );
  assert.equal((await guardian.receipts.list({ studentId })).length, 2);
  assert.equal(
    (await guardian.me.getAttendance({ studentId }))[0].status,
    "excused",
  );
  await admin.guardians.unlink({ studentId, contactId: contact.id });
  await assert.rejects(guardian.receipts.list({ studentId }));
  await staff.memberships.pause({ id: member.id });
  assert.deepEqual(await generate(), []);
  await staff.memberships.resume({ id: member.id });
  await admin.settings.update({ config: { ...config, firstMonth: "next" } });
  const [part] = await staff.memberships.create({
    studentId,
    plan: "Partial",
    start: "2026-02-15",
    end: "2026-02-28",
    fee: 1000,
  });
  const partial = (period) =>
    admin.fees.generate({ membershipId: part.id, period });
  for (const month of ["2026-01", "2026-02", "2026-03"])
    assert.deepEqual(await partial(month), []);
  await admin.settings.update({
    config: { ...config, firstMonth: "prorated" },
  });
  assert.equal((await partial("2026-02"))[0].amount_minor, 500);
  await admin.settings.update({ config });
  const [next] = await admin.ranks.create({ name: "Yellow" });
  await admin.ranks.reorder({ order: [rank.id, next.id] });
  await assert.rejects(admin.ranks.reorder({ order: [rank.id, rank.id] }));
  const [req] = await admin.requirements.create({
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
  await admin.promotions.complete({
    studentId,
    coach: teacher,
    from: rank.id,
    to: next.id,
    passed: true,
  });
  assert.equal(
    (await student.students.get({ studentId })).currentRank,
    next.id,
  );
  const [tour] = await admin.tournaments.create({
    name: "Winter",
    date: "2026-02-01",
  });
  await staff.competitions.recordResult({
    studentId,
    tournamentId: tour.id,
    category: "Junior",
    place: 1,
  });
  assert.equal((await student.me.getCompetitions({ studentId }))[0].place, 1);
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
  const [inv] = await adminClient.accounts.invite({
    verified: true,
    email: "new@example.com",
    role: "staff",
  });
  await execute(env, inv.id);
  await execute(env, inv.id);
  assert.equal(messages.length, 1);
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
    "staff",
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
  await execute(env, recovery.id);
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
  // Account activation must establish a relationship, even for an existing login.
  const pending = async (input) => {
    const [row] = await adminClient.accounts.invite({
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
  assert.equal((await parentApi.me.getStudents({})).length, 1);
  await admin.guardians.revokeAccess({ userId: parent.id, studentId });
  assert.equal((await parentApi.me.getStudents({})).length, 0);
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
  assert.equal((await parentApi.me.getStudents({})).length, 1);
  const { student_id: second } = await staff.students.create({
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
    (await api("student", secondRow.user_id).me.getStudents({}))[0].student_id,
    second,
  );
  await assert.rejects(
    api("student", secondRow.user_id).students.get({ studentId }),
  );
  const invalid = await pending({
    role: "staff",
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
  const [schedule] = await admin.schedules.create({
    coach: teacher,
    groupId: group.id,
    minute: 30,
    weekday: 2,
    duration: 60,
    start: "2024-01-01",
  });
  await admin.schedules.generate({ id: schedule.id });
  await admin.schedules.generate({ id: schedule.id });
  assert.ok(
    (await sql("SELECT * FROM @classSession WHERE schedule_id=?", schedule.id))
      .results.length >= 4,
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
  const { public_id: bulkClass } = await staff.classes.create({
    coach: teacher,
    groups: [group.id],
    start: later,
    end: later + 3600000,
  });
  await sql(
    "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<49) INSERT INTO @persons(firstName,lastName,birthDate,currentRank) SELECT 'Bulk',x,'2010-01-01',? FROM n",
    rank.id,
  );
  await sql(
    "INSERT INTO @personGroup(personId,groupId) SELECT id,? FROM @persons WHERE firstName='Bulk'",
    group.id,
  );
  await coach.classes.start({ classId: bulkClass });
  const roster = await coach.attendance.getRoster({ classId: bulkClass });
  assert.equal(roster.length, 50);
  await assert.rejects(
    coach.attendance.finalize({
      classId: bulkClass,
      markRemainingAbsent: false,
    }),
  );
  const marks = roster.map(({ student_id }) => ({
    studentId: student_id,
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
        "SELECT count(*) n FROM @audit_event WHERE action='attendance.insert' AND actor_id='coach'",
      )
    ).results[0].n >= 50,
    true,
  );
  assert.equal((await sql("SELECT * FROM @audit_context")).results.length, 0);
  assert.equal((await sql("PRAGMA foreign_key_check")).results.length, 0);
  const original = global.fetch;
  try {
    global.fetch = async () =>
      new Response(readFileSync("public/ji-do-kwan.png"));
    const card = await serve(
      ctx,
      bucket,
      new Request(env.BETTER_AUTH_URL + "/files/card/" + studentId),
    );
    assert.equal(card.headers.get("Content-Type"), "application/pdf");
    assert.ok((await card.arrayBuffer()).byteLength > 2000);
  } finally {
    global.fetch = original;
  }
});
