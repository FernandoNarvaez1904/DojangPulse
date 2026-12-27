import { Temporal } from "@js-temporal/polyfill";
import assert from "node:assert/strict";
export async function management({
  admin,

  student,
  coach,
  api,
  sql,
  studentId,
  teacher,
  group,
  next,
  profile,
  member,
  part,
  schedule,
  contact,
  req,
  classId,
  parentApi,
}) {
  const reason = "Test correction";
  const first = async (q, ...params) => (await sql(q, ...params)).results[0];

  const read = async (domain, id) => (await admin[domain].get({ id })).revision;
  // The same class must be discoverable from the signed-in coach without a supplied actor.
  assert.ok(
    (await coach.me.getClasses({})).items.some((x) => x.id === classId),
  );
  assert.equal((await api("coach", "other").me.getClasses({})).items.length, 0);
  assert.ok(
    (await coach.instructors.getSchedule({ coachId: teacher })).items.length,
  );
  assert.ok((await admin.instructors.list({})).items.length);
  assert.ok(
    (await admin.classes.list({ state: "completed" })).items.length >= 2,
  );
  assert.equal((await coach.me.getPortalContext({})).coachId, teacher);
  assert.equal((await student.me.getPortalContext({})).coachId, null);
  assert.ok(
    (await student.me.getStudents({})).items.some(
      (item) =>
        item.self &&
        item.rankName === "Blanco Avanzado · 9.º Gup" &&
        !("birthDate" in item),
    ),
  );
  const roster = await coach.classes.getAssignments({ classId });
  assert.equal(roster.groups[0].id, group.id);
  assert.ok(
    roster.instructors.some((x) => x.primary && x.studentId === teacher),
  );
  await assert.rejects(
    api("coach", "stranger").classes.getAssignments({ classId }),
  );
  assert.equal((await student.me.getProfile({})).id, "student");
  assert.ok(
    (await student.me.getPermissions({})).operations.includes("students.get"),
  );
  assert.ok((await student.me.getSchedule({ studentId })).items.length);
  const full = await admin.students.getProfile({ studentId });
  assert.equal(full.rankName, "Blanco Avanzado · 9.º Gup");
  assert.equal(full.groups[0].id, group.id);
  assert.equal(full.memberships[0].studentId, studentId);
  assert.equal(full.guardians[0].id, contact.id);
  await assert.rejects(student.students.getProfile({ studentId }));
  assert.ok(
    (await admin.guardians.listForStudent({ studentId })).items.some(
      (x) => x.userId,
    ),
  );
  assert.equal(
    (await admin.guardians.getStudents({ contactId: contact.id })).items[0]
      .guardian,
    true,
  );
  await admin.guardians.update({
    studentId,
    contactId: contact.id,
    guardian: false,
    emergency: true,
    relationship: "Emergency",
  });
  assert.equal((await first("SELECT count(*) n FROM @guardian_access")).n, 0);
  assert.equal((await parentApi.me.getStudents({})).items.length, 0);
  await admin.medical.update({
    studentId,
    allergies: "Test allergy",
    conditions: null,
    instructions: "Sample only",
  });
  assert.equal(
    (await admin.medical.get({ studentId })).allergies,
    "Test allergy",
  );
  const emergency = (
    await coach.medical.getEmergencySummary({ studentId, classId })
  ).items[0];
  assert.equal(emergency.instructions, "Sample only");
  assert.ok(!("conditions" in emergency));
  assert.ok(emergency.contactName);
  const report = await admin.reports.attendance({
    studentId,
    groupId: group.id,
  });
  assert.equal(report.items[0].attendancePercent, 100);
  assert.ok(report.items[0].present >= 2);
  await assert.rejects(
    admin.reports.attendance({
      startDate: "2026-04-01",
      endDate: "2026-01-01",
    }),
  );
  const school = await admin.settings.get({});
  const ledger = await admin.billing.getTransactions({ studentId });
  assert.ok(
    ledger.items.some((x) => x.kind === "payment" && x.amountMinor === 700),
  );
  assert.ok(
    ledger.items.some((x) => x.kind === "reversal" && x.amountMinor === -500),
  );
  assert.ok(
    ledger.items.some((x) => x.kind === "adjustment" && x.amountMinor === -10),
  );
  assert.equal(
    (await admin.billing.getTransactions({ studentId, kind: "reversal" })).items
      .length,
    1,
  );
  assert.ok((await admin.payments.list({ studentId })).items.length);
  assert.ok(
    (await admin.billing.getSummary({ period: "2026-02" })).items.length,
  );
  const dashboard = await admin.reports.dashboard({});
  assert.ok(dashboard.activeStudents >= 50);
  assert.ok(dashboard.upcomingClasses >= 1);
  const total = await first(
    "SELECT sum(amount_minor)-(SELECT sum(amount) FROM @payment_reversal) total FROM @payment",
  );
  assert.equal(
    dashboard.balances.find((r) => r.currency === school.currency).revenueMinor,
    total.total,
  );
  assert.ok(
    (await admin.fees.getOutstanding({ overdueOnly: true })).items.every(
      (x) => x.overdue === true,
    ),
  );
  const today = Temporal.Now.plainDateISO(school.timezone);
  for (const [period, extra] of [
    ["2098-01", 0],
    ["2098-02", 1],
  ]) {
    const due = today.subtract({ days: school.graceDays + extra }).toString();
    await sql(
      "INSERT INTO @fee(membership_id,period,due_on,amount_minor) SELECT id,?,?,100 FROM @membership WHERE public_id=?",
      period,
      due,
      member.id,
    );
    const { id } = await first(
      "SELECT public_id id FROM @fee WHERE period=?",
      period,
    );
    assert.equal((await admin.fees.get({ id })).overdue, extra === 1);
    const filtered = await admin.fees.getOutstanding({
      startDate: due,
      endDate: due,
      overdueOnly: true,
    });
    assert.equal(
      filtered.items.some((row) => row.id === id),
      extra === 1,
    );
  }
  const batch = { membershipIds: [member.id, part.id], period: "2026-04" };
  assert.deepEqual(await admin.fees.generateBulk(batch), {
    generated: 1,
    skipped: 1,
  });
  assert.equal((await admin.fees.generateBulk(batch)).generated, 0);
  assert.equal(
    (await first("SELECT count(*) n FROM @fee WHERE period='2026-04'")).n,
    1,
  );
  assert.ok((await admin.memberships.list({ studentId })).items.length >= 2);
  await admin.memberships.updateTerms({
    id: member.id,
    period: "2099-02",
    fee: 3500,
    revision: await read("memberships", member.id),
  });
  assert.equal(
    (await admin.memberships.getHistory({ id: member.id })).items[0]
      .monthlyFeeMinor,
    3500,
  );
  await admin.memberships.end({ id: member.id, end: "2099-04-30" });
  assert.equal(
    (
      await first(
        "SELECT ends_on FROM @membership WHERE public_id=?",
        member.id,
      )
    ).ends_on,
    "2099-04-30",
  );
  const invite = await admin.accounts.invite({
    email: "retry@example.test",
    role: "admin",
    verified: true,
  });
  const sent = await admin.accounts.resendInvitation({ id: invite.id });
  assert.notEqual(sent.id, invite.id);
  assert.equal(
    (await first("SELECT state FROM @invitation WHERE id=?", invite.id)).state,
    "revoked",
  );
  const pending = (
    await admin.accounts.listInvitations({ search: "retry@", state: "pending" })
  ).items;
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, sent.id);
  assert.ok(!("tokenHash" in pending[0]));
  await assert.rejects(admin.accounts.resendInvitation({ id: invite.id }));
  await admin.accounts.revokeInvitation({ id: sent.id });
  await sql(
    "INSERT INTO @user(id,name,email,role) VALUES('operator','Coach','operator@example.test','coach')",
  );
  const change = { userId: "operator", permission: "me.getClasses", reason };
  await admin.accounts.revokePermission(change);
  const operator = api("coach", "operator");
  await assert.rejects(operator.me.getClasses({}), {
    code: "FORBIDDEN",
  });
  await admin.accounts.grantPermission(change);
  await operator.me.getClasses({});
  const account = { id: "operator", reason };
  await admin.accounts.revokeSessions(account);
  await admin.accounts.suspend(account);
  assert.equal((await admin.accounts.get({ id: "operator" })).banned, true);
  await admin.accounts.restore(account);
  await admin.accounts.revokeRole({ ...account, role: "coach" });
  assert.equal(
    (await first("SELECT role FROM @user WHERE id='operator'")).role,
    "user",
  );
  assert.ok((await admin.accounts.list({})).items.length);
  const bulk = {
    students: [
      {
        ...profile,
        membership: { plan: "Monthly", fee: 1000, start: "2026-01-01" },
        firstName: "Imported A",
      },
      {
        ...profile,
        membership: { plan: "Monthly", fee: 1000, start: "2026-01-01" },
        firstName: "Imported B",
      },
    ],
    idempotencyKey: "two",
  };
  await assert.rejects(
    admin.students.importBulk({
      ...bulk,
      students: [bulk.students[0], { ...profile, rankId: "a".repeat(32) }],
    }),
  );
  assert.equal(
    (
      await first(
        "SELECT count(*) n FROM @persons WHERE firstName LIKE 'Imported%'",
      )
    ).n,
    0,
  );
  const imported = await admin.students.importBulk(bulk);
  assert.deepEqual(await admin.students.importBulk(bulk), imported);
  assert.equal(new Set(imported.studentIds).size, 2);
  await assert.rejects(
    admin.students.importBulk({ ...bulk, students: bulk.students.slice(1) }),
  );
  const [x, y] = imported.studentIds;
  const other = await admin.groups.create({ name: "Extra" });
  await assert.rejects(
    admin.enrollment.createBulk({
      groupId: other.id,
      studentIds: [x, "JDK-00000000"],
    }),
  );
  assert.equal(
    (
      await first(
        "SELECT count(*) n FROM @personGroup WHERE groupId=(SELECT id FROM @groups WHERE public_id=?)",
        other.id,
      )
    ).n,
    0,
  );
  await admin.enrollment.createBulk({
    groupId: other.id,
    studentIds: imported.studentIds,
  });
  assert.equal(
    (await admin.groups.getRoster({ groupId: other.id })).items.length,
    2,
  );
  await admin.enrollment.transfer({
    groupId: other.id,
    target: group.id,
    studentId: x,
  });
  await admin.enrollment.remove({ studentId: y, groupId: other.id });
  await admin.instructors.activate({ studentId: y });
  const start = Date.now() + 120 * 86400000;
  const future = await admin.classes.create({
    coachId: teacher,
    groups: [group.id],
    start,
    end: start + 3600000,
  });
  const assignment = { classId: future.id, coachId: y };
  await admin.classes.assignInstructor(assignment);
  await admin.classes.assignGroup({ classId: future.id, groupId: other.id });
  assert.equal(
    (await admin.classes.getAssignments({ classId: future.id })).instructors
      .length,
    2,
  );
  await admin.classes.removeGroup({ classId: future.id, groupId: other.id });
  await admin.classes.removeInstructor(assignment);
  await admin.instructors.deactivate({ studentId: y });
  const moved = {
    classId: future.id,
    start: start + 7200000,
    end: start + 10800000,
    reason,
    revision: 1,
  };
  await admin.classes.reschedule(moved);
  await assert.rejects(coach.classes.reschedule(moved));
  await coach.classes.cancel({ classId: future.id, reason });
  assert.equal(
    (
      await first(
        "SELECT state FROM @classSession WHERE public_id=?",
        future.id,
      )
    ).state,
    "cancelled",
  );
  const patch = {
    id: other.id,
    revision: await read("groups", other.id),
    name: "Changed",
  };
  await admin.groups.update(patch);
  await assert.rejects(
    admin.groups.update({ ...patch, name: "Stale" }),
    (e) =>
      e.code === "CONFLICT" &&
      e.data.reason === "STATE_CONFLICT" &&
      typeof e.data.requestId === "string",
  );
  assert.equal(
    (await first("SELECT name FROM @groups WHERE public_id=?", other.id)).name,
    "Changed",
  );
  const person = {
    studentId: y,
    firstName: "Imported C",
    lastName: "Test",
    birthDate: "2010-01-01",
    revision: 1,
  };
  await admin.students.update(person);
  await admin.students.archive({ studentId: y });
  assert.ok(
    (
      await admin.students.list({ search: "Imported C", archived: true })
    ).items.some((s) => s.studentId === y),
  );
  await admin.students.restore({ studentId: y });
  await admin.contacts.update({
    id: contact.id,
    revision: await read("contacts", contact.id),
    name: "Family",
    phone: "456",
    email: null,
    address: null,
  });
  await admin.requirements.update({
    id: req.id,
    revision: await read("requirements", req.id),
    name: "Kicks",
    level: 3,
  });
  const promotion = (await admin.promotions.list({ studentId })).items[0];
  await admin.promotions.correct({ promotionId: promotion.id, reason });
  assert.equal(
    (await first("SELECT count(*) n FROM @promotion_correction")).n,
    1,
  );
  for (const [domain, id, filters] of [
    ["groups", other.id, {}],
    ["contacts", contact.id, {}],

    ["requirements", req.id, { rankId: next.id }],
    ["schedules", schedule.id, {}],
  ]) {
    await admin[domain].archive({ id });
    assert.ok(
      (
        await admin[domain].list({ ...filters, archived: true, sort: "desc" })
      ).items.some((r) => r.id === id),
      domain,
    );
    await admin[domain].restore({ id });
    const table =
      {
        requirements: "rankRequirement",
        schedules: "schedule",
      }[domain] ?? domain;
    assert.equal(
      (
        await first(
          "SELECT archived_at FROM @" + table + " WHERE public_id=?",
          id,
        )
      ).archived_at,
      null,
    );
  }
}
