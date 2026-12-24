import { Temporal } from "@js-temporal/polyfill";
import assert from "node:assert/strict";
export async function management({
  admin,
  staff,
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
  tour,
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
  assert.ok((await staff.instructors.list({})).items.length);
  assert.ok(
    (await staff.classes.list({ state: "completed" })).items.length >= 2,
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
  const full = await staff.students.getProfile({ studentId });
  assert.equal(full.rankName, "Yellow");
  assert.equal(full.groups[0].id, group.id);
  assert.equal(full.memberships[0].studentId, studentId);
  assert.equal(full.guardians[0].id, contact.id);
  await assert.rejects(student.students.getProfile({ studentId }));
  assert.ok(
    (await staff.guardians.listForStudent({ studentId })).items.some(
      (x) => x.userId,
    ),
  );
  assert.equal(
    (await staff.guardians.getStudents({ contactId: contact.id })).items[0]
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
  assert.ok((await admin.medical.getAccessHistory({ studentId })).items.length);
  const report = await staff.reports.attendance({
    studentId,
    groupId: group.id,
  });
  assert.equal(report.items[0].attendancePercent, 100);
  assert.ok(report.items[0].present >= 2);
  await assert.rejects(
    staff.reports.attendance({
      startDate: "2026-04-01",
      endDate: "2026-01-01",
    }),
  );
  const school = await staff.settings.get({});
  const ledger = await staff.billing.getTransactions({ studentId });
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
    (await staff.billing.getTransactions({ studentId, kind: "reversal" })).items
      .length,
    1,
  );
  assert.ok((await staff.payments.list({ studentId })).items.length);
  assert.ok(
    (await staff.billing.getSummary({ period: "2026-02" })).items.length,
  );
  const dashboard = await staff.reports.dashboard({});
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
    (await staff.fees.getOutstanding({ overdueOnly: true })).items.every(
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
    assert.equal((await staff.fees.get({ id })).overdue, extra === 1);
    const filtered = await staff.fees.getOutstanding({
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
  assert.ok((await staff.memberships.list({ studentId })).items.length >= 2);
  await staff.memberships.updateTerms({
    id: member.id,
    period: "2099-02",
    fee: 3500,
    revision: await read("memberships", member.id),
  });
  assert.equal(
    (await staff.memberships.getHistory({ id: member.id })).items[0]
      .monthlyFeeMinor,
    3500,
  );
  await staff.memberships.end({ id: member.id, end: "2099-04-30" });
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
    role: "staff",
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
  assert.ok((await admin.audit.getJobHealth({})).items.length);
  const activity = (
    await admin.audit.getUserActivity({ id: "admin" })
  ).items.find((x) => x.operationId);
  assert.ok(
    (await admin.audit.getOperation({ id: activity.operationId })).items.length,
  );
  await sql(
    "INSERT INTO @user(id,name,email,role) VALUES('operator','Office','operator@example.test','staff')",
  );
  const change = { userId: "operator", permission: "contacts.get", reason };
  await admin.accounts.revokePermission(change);
  const operator = api("staff", "operator");
  await assert.rejects(operator.students.getProfile({ studentId }), {
    code: "FORBIDDEN",
  });
  await admin.accounts.grantPermission(change);
  await operator.students.getProfile({ studentId });
  const account = { id: "operator", reason };
  await admin.accounts.revokeSessions(account);
  await admin.accounts.suspend(account);
  assert.equal((await admin.accounts.get({ id: "operator" })).banned, true);
  await admin.accounts.restore(account);
  await admin.accounts.revokeRole({ ...account, role: "staff" });
  assert.equal(
    (await first("SELECT role FROM @user WHERE id='operator'")).role,
    "user",
  );
  assert.ok((await admin.accounts.list({})).items.length);
  const bulk = {
    students: [
      { ...profile, firstName: "Imported A" },
      { ...profile, firstName: "Imported B" },
    ],
    idempotencyKey: "two",
  };
  await assert.rejects(
    staff.students.importBulk({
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
  const imported = await staff.students.importBulk(bulk);
  assert.deepEqual(await staff.students.importBulk(bulk), imported);
  assert.equal(new Set(imported.studentIds).size, 2);
  await assert.rejects(
    staff.students.importBulk({ ...bulk, students: bulk.students.slice(1) }),
  );
  const [x, y] = imported.studentIds;
  const other = await admin.groups.create({ name: "Extra" });
  await assert.rejects(
    staff.enrollment.createBulk({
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
  await staff.enrollment.createBulk({
    groupId: other.id,
    studentIds: imported.studentIds,
  });
  assert.equal(
    (await staff.groups.getRoster({ groupId: other.id })).items.length,
    2,
  );
  await staff.enrollment.transfer({
    groupId: other.id,
    target: group.id,
    studentId: x,
  });
  await staff.enrollment.remove({ studentId: y, groupId: other.id });
  await admin.instructors.activate({ studentId: y });
  const start = Date.now() + 120 * 86400000;
  const future = await staff.classes.create({
    coachId: teacher,
    groups: [group.id],
    start,
    end: start + 3600000,
  });
  const assignment = { classId: future.id, coachId: y };
  await staff.classes.assignInstructor(assignment);
  await staff.classes.assignGroup({ classId: future.id, groupId: other.id });
  assert.equal(
    (await staff.classes.getAssignments({ classId: future.id })).instructors
      .length,
    2,
  );
  await staff.classes.removeGroup({ classId: future.id, groupId: other.id });
  await staff.classes.removeInstructor(assignment);
  await admin.instructors.deactivate({ studentId: y });
  const moved = {
    classId: future.id,
    start: start + 7200000,
    end: start + 10800000,
    reason,
    revision: 1,
  };
  await staff.classes.reschedule(moved);
  await assert.rejects(staff.classes.reschedule(moved));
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
  await staff.groups.update(patch);
  await assert.rejects(
    staff.groups.update({ ...patch, name: "Stale" }),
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
  await staff.students.update(person);
  await staff.students.archive({ studentId: y });
  assert.ok(
    (
      await staff.students.list({ search: "Imported C", archived: true })
    ).items.some((s) => s.studentId === y),
  );
  await staff.students.restore({ studentId: y });
  await staff.contacts.update({
    id: contact.id,
    revision: await read("contacts", contact.id),
    name: "Family",
    phone: "456",
    email: null,
    address: null,
  });
  await staff.tournaments.update({
    id: tour.id,
    revision: await read("tournaments", tour.id),
    name: "Spring",
    date: "2026-02-01",
    location: null,
  });
  await admin.ranks.update({
    id: rank.id,
    revision: await read("ranks", rank.id),
    name: "Beginner",
  });
  await admin.requirements.update({
    id: req.id,
    revision: await read("requirements", req.id),
    name: "Kicks",
    level: 3,
  });
  const promotion = (await staff.promotions.list({ studentId })).items[0];
  await admin.promotions.correct({ promotionId: promotion.id, reason });
  assert.equal(
    (await first("SELECT count(*) n FROM @promotion_correction")).n,
    1,
  );
  for (const [domain, id, filters] of [
    ["groups", other.id, {}],
    ["contacts", contact.id, {}],
    ["tournaments", tour.id, {}],
    ["ranks", rank.id, {}],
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
        tournaments: "tournament",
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
