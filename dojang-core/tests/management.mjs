import assert from "node:assert/strict";
export async function management({
  admin,

  student,
  api,
  sql,
  studentId,
  group,
  next,
  profile,
  schedule,
  contact,
  req,
  classId,
  parentApi,
}) {
  assert.equal(
    (await student.me.getPortalContext({})).timezone,
    "America/Managua",
  );
  const reason = "Test correction";
  const first = async (q, ...params) => (await sql(q, ...params)).results[0];

  const read = async (domain, id) => (await admin[domain].get({ id })).revision;
  assert.ok(
    (await admin.classes.list({ state: "completed" })).items.length >= 2,
  );
  assert.ok(
    (await student.me.getStudents({})).items.some(
      (item) =>
        item.self &&
        item.rankName === "Blanco Avanzado · 9.º Gup" &&
        !("birthDate" in item),
    ),
  );
  assert.equal((await student.me.getProfile({})).id, "student");
  assert.ok(
    (await student.me.getPermissions({})).operations.includes("students.get"),
  );
  assert.ok((await student.me.getSchedule({ studentId })).items.length);
  const entry = async () =>
    (await admin.students.list({ search: studentId })).items[0];
  assert.equal((await entry()).photoUrl, null);
  for (const [rankId, groupId, n] of [
    ["GUP_9", group.id, 1],
    ["GUP_10", group.id, 0],
    ["GUP_9", null, 0],
  ])
    assert.equal(
      (await admin.students.list({ search: studentId, rankId, groupId })).items
        .length,
      n,
    );
  const names = (
    await admin.students.list({ sortBy: "name", limit: 100 })
  ).items.map((item) =>
    item.firstName
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""),
  );
  assert.deepEqual(names, [...names].sort());
  for (const sort of ["asc", "desc"]) {
    const items = (
      await admin.students.list({ sortBy: "rank", sort, limit: 100 })
    ).items;
    const ranks = (await sql("SELECT name,code FROM @ranks")).results;
    const order = items
      .map((item) => ranks.find((rank) => rank.name === item.rankName)?.code)
      .filter(Boolean)
      .map((code) => {
        const [type, n] = code.split("_");
        return type === "GUP"
          ? -Number(n)
          : type === "POOM"
            ? Number(n)
            : 10 + Number(n);
      });
    assert.ok(order.length);
    assert.deepEqual(
      order,
      [...order].sort((a, b) => (sort === "asc" ? a - b : b - a)),
    );
  }
  const setPhoto = (key) =>
    sql(
      "UPDATE @persons SET photo_key=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?)",
      key,
      studentId,
    );
  await setPhoto("private/test.jpg");
  const portrait = await entry();
  assert.equal(portrait.photoUrl, "/files/photo/" + studentId);
  assert.ok(!JSON.stringify(portrait).includes("private/test.jpg"));
  await setPhoto(null);
  const full = await admin.students.getProfile({ studentId });
  assert.equal(full.rankName, "Blanco Avanzado · 9.º Gup");
  assert.equal(full.groups[0].id, group.id);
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
  const absenceGroup = await first(
    "INSERT INTO @groups(name) VALUES('Ausencias') RETURNING id",
  );
  await sql(
    "INSERT INTO @personGroup(personId,groupId) SELECT person_id,? FROM @registration WHERE student_id=?",
    absenceGroup.id,
    studentId,
  );
  for (const [days, approve, requester] of [
    [1, true, parentApi],
    [2, false, student],
  ]) {
    const start = Date.now() + days * 86400000;
    const session = await first(
      "INSERT INTO @classSession(public_id,start_time,end_time) VALUES(lower(hex(randomblob(16))),?,?) RETURNING id,public_id",
      start,
      start + 3600000,
    );
    await sql(
      "INSERT INTO @classSessionGroup(session_id,group_id) VALUES(?,?)",
      session.id,
      absenceGroup.id,
    );
    const key = { classId: session.public_id, studentId };
    const request = { ...key, reason: "Viaje familiar" };
    await assert.rejects(
      api("student", "stranger").attendance.requestAbsence(request),
    );
    await assert.rejects(
      requester.attendance.requestAbsence({ ...request, reason: "  " }),
    );
    await requester.attendance.requestAbsence(request);
    await assert.rejects(student.attendance.requestAbsence(request));
    assert.equal(
      (
        await first(
          "SELECT reason FROM @absence_request WHERE session_id=?",
          session.id,
        )
      ).reason,
      request.reason,
    );
    assert.equal(
      (await admin.attendance.listAbsences({ classId: key.classId })).items[0]
        .studentId,
      studentId,
    );
    const state = async () =>
      (await requester.me.getSchedule({ studentId, limit: 100 })).items.find(
        (x) => x.id === key.classId,
      )?.absenceStatus;
    assert.equal(await state(), "pending");
    await assert.rejects(
      api("student", "stranger").me.getHistory({ studentId }),
    );
    const events = async () =>
      (
        await requester.me.getHistory({
          studentId,
          filter: "absences",
          sort: "desc",
        })
      ).items.find((x) => x.eventKey === key.classId);
    assert.equal((await events()).status, "pending");
    await assert.rejects(
      requester.attendance.reviewAbsence({ ...key, approve }),
    );
    if (!approve) {
      await admin.classes.start({ classId: key.classId });
      await assert.rejects(
        admin.attendance.finalize({
          classId: key.classId,
          markRemainingAbsent: true,
        }),
      );
    }
    await admin.attendance.reviewAbsence({ ...key, approve });
    await assert.rejects(
      admin.attendance.reviewAbsence({ ...key, approve: !approve }),
    );
    const expected = approve ? "excused" : "absent";
    assert.equal(await state(), expected);
    const mark = () =>
      first("SELECT status FROM @attendance WHERE session_id=?", session.id);
    if (approve) {
      assert.equal(await mark(), undefined);
      await admin.classes.start({ classId: key.classId });
    }
    assert.equal((await mark()).status, expected);
    assert.equal((await events()).status, expected);
    const reviewed = (
      await admin.attendance.listAbsences({ classId: key.classId })
    ).items[0];
    assert.equal(reviewed.reason, request.reason);
    assert.equal(reviewed.decision, expected);
    await admin.attendance.finalize({
      classId: key.classId,
      markRemainingAbsent: false,
    });
  }
  const timeline = (await admin.me.getHistory({ studentId, limit: 100 })).items;
  for (const kind of [
    "registration",
    "group",
    "class",
    "progress",
    "promotion",
  ])
    assert.ok(
      timeline.some((event) => event.kind === kind),
      kind,
    );
  const blank = await admin.medical.get({ studentId });
  assert.equal(blank.bloodType, null);
  const own = {
    studentId,
    ...blank,
    previous: blank,
    bloodType: "B-",
    allergies: "Test",
    emergencyPhone: "12345678",
  };
  await assert.rejects(student.me.getMedical({ studentId }), {
    code: "FORBIDDEN",
  });
  await assert.rejects(student.me.updateMedical(own), { code: "FORBIDDEN" });
  assert.deepEqual(await parentApi.me.getMedical({ studentId }), blank);
  const { fields: original } = await parentApi.me.getCardVisibility({
    studentId,
  });
  assert.equal(original.length, 9);
  assert.ok(!original.includes("blood"));
  const privacy = { studentId, previous: original, fields: ["rank"] };
  await assert.rejects(student.me.updateCardVisibility(privacy), {
    code: "FORBIDDEN",
  });
  await parentApi.me.updateCardVisibility(privacy);
  assert.equal(
    (
      await first(
        "SELECT card_visibility FROM @medical JOIN @registration USING(person_id) WHERE student_id=?",
        studentId,
      )
    ).card_visibility,
    4,
  );
  await assert.rejects(parentApi.me.updateCardVisibility(privacy));
  await parentApi.me.updateMedical(own);
  const edited = await parentApi.me.getMedical({ studentId });
  assert.equal(edited.bloodType, "B-");
  assert.equal(edited.emergencyPhone, "12345678");
  assert.equal(
    (
      await first(
        "SELECT allergies FROM @medical JOIN @registration USING(person_id) WHERE student_id=?",
        studentId,
      )
    ).allergies,
    "Test",
  );
  await parentApi.me.updateMedical({ studentId, ...blank, previous: edited });
  const changeBirth =
    "UPDATE @persons SET birthDate=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?)";
  const before = await first(
    "SELECT birthDate FROM @persons p JOIN @registration r ON p.id=r.person_id WHERE r.student_id=?",
    studentId,
  );
  await sql(changeBirth, "1990-01-01", studentId);
  await student.me.updateCardVisibility({
    studentId,
    previous: ["rank"],
    fields: original,
  });
  assert.deepEqual(await parentApi.me.getMedical({ studentId }), blank);
  await parentApi.me.updateMedical(own);
  assert.deepEqual(await student.me.getMedical({ studentId }), edited);
  await parentApi.me.updateMedical({ studentId, ...blank, previous: edited });
  const otherStudent = await first(
    "SELECT student_id FROM @registration WHERE student_id<>?",
    studentId,
  );
  await assert.rejects(
    parentApi.me.updateCardVisibility({
      ...privacy,
      studentId: otherStudent.student_id,
    }),
    { code: "FORBIDDEN" },
  );
  await assert.rejects(
    student.me.getMedical({ studentId: otherStudent.student_id }),
  );
  await assert.rejects(
    student.me.updateMedical({ ...own, studentId: otherStudent.student_id }),
  );
  await assert.rejects(
    parentApi.me.updateMedical({ ...own, studentId: otherStudent.student_id }),
    { code: "FORBIDDEN" },
  );
  await student.me.updateMedical(own);
  await assert.rejects(student.me.updateMedical({ ...own, allergies: null }));
  const saved = await student.me.getMedical({ studentId });
  assert.equal(saved.emergencyPhone, "12345678");
  assert.deepEqual(
    await first(
      "SELECT blood_type,allergies,emergency_phone FROM @medical JOIN @registration USING(person_id) WHERE student_id=?",
      studentId,
    ),
    { blood_type: "B-", allergies: "Test", emergency_phone: "12345678" },
  );
  await student.me.updateMedical({ studentId, ...blank, previous: saved });
  assert.deepEqual(await student.me.getMedical({ studentId }), blank);
  await sql(changeBirth, before.birthDate, studentId);
  await admin.guardians.update({
    studentId,
    contactId: contact.id,
    guardian: false,
    emergency: true,
    relationship: "Emergency",
  });
  assert.equal((await first("SELECT count(*) n FROM @guardian_access")).n, 0);
  assert.equal((await parentApi.me.getStudents({})).items.length, 0);
  await assert.rejects(parentApi.me.getMedical({ studentId }), {
    code: "FORBIDDEN",
  });
  await assert.rejects(parentApi.me.updateMedical(own), { code: "FORBIDDEN" });
  const info = {
    studentId,
    allergies: null,
    conditions: null,
    instructions: null,
  };
  for (const bloodType of ["O-", "AB+"]) {
    await admin.medical.update({ ...info, bloodType });
    assert.equal(
      (
        await first(
          "SELECT blood_type FROM @medical JOIN @registration USING(person_id) WHERE student_id=?",
          studentId,
        )
      ).blood_type,
      bloodType,
    );
  }
  await assert.rejects(admin.medical.update({ ...info, bloodType: "X+" }));
  assert.ok(Object.values(blank).every((value) => value === null));
  await admin.medical.update({
    studentId,
    emergencyName: "Primary",
    emergencyRelationship: null,
    emergencyPhone: "12345678",
  });
  await admin.medical.update({
    studentId,
    allergies: "Test allergy",
    conditions: null,
    instructions: "Sample only",
  });
  assert.equal((await admin.medical.get({ studentId })).bloodType, "AB+");
  await admin.medical.update({
    ...info,
    allergies: "Test allergy",
    instructions: "Sample only",
    bloodType: null,
  });
  assert.equal((await admin.medical.get({ studentId })).bloodType, null);
  assert.equal(
    (await admin.medical.get({ studentId })).allergies,
    "Test allergy",
  );
  assert.equal(
    (
      await first(
        "SELECT emergency_name FROM @medical JOIN @registration USING(person_id) WHERE student_id=?",
        studentId,
      )
    ).emergency_name,
    "Primary",
  );
  assert.equal(
    (await admin.medical.getEmergencySummary({ studentId, classId })).items
      .length,
    2,
  );
  const emergency = (
    await admin.medical.getEmergencySummary({ studentId, classId })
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
  const dashboard = await admin.reports.dashboard({});
  assert.ok(dashboard.activeStudents >= 50);
  assert.ok(dashboard.upcomingClasses >= 1);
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
    "INSERT INTO @user(id,name,email,role) VALUES('operator','Guardian','operator@example.test','guardian')",
  );
  const change = { userId: "operator", permission: "me.getStudents", reason };
  await admin.accounts.revokePermission(change);
  const operator = api("guardian", "operator");
  await assert.rejects(operator.me.getStudents({}), {
    code: "FORBIDDEN",
  });
  await admin.accounts.grantPermission(change);
  await operator.me.getStudents({});
  const account = { id: "operator", reason };
  await admin.accounts.revokeSessions(account);
  await admin.accounts.suspend(account);
  assert.equal((await admin.accounts.get({ id: "operator" })).banned, true);
  await admin.accounts.restore(account);
  await admin.accounts.revokeRole({ ...account, role: "guardian" });
  assert.equal(
    (await first("SELECT role FROM @user WHERE id='operator'")).role,
    "user",
  );
  assert.ok((await admin.accounts.list({})).items.length);
  const bulk = {
    students: [
      {
        ...profile,
        firstName: "Imported A",
      },
      {
        ...profile,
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
  const start = Date.now() + 120 * 86400000;
  const future = await admin.classes.create({
    groups: [group.id],
    start,
    end: start + 3600000,
  });
  await admin.classes.assignGroup({ classId: future.id, groupId: other.id });
  await admin.classes.removeGroup({ classId: future.id, groupId: other.id });
  const moved = {
    classId: future.id,
    start: start + 7200000,
    end: start + 10800000,
    reason,
    revision: 1,
  };
  await admin.classes.reschedule(moved);
  await assert.rejects(student.classes.reschedule(moved));
  await admin.classes.cancel({ classId: future.id, reason });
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
  await admin.students.update({ ...person, height: 162.5, weight: 55.7 });
  const measured = await admin.students.getProfile({ studentId: y });
  assert.equal(measured.weight, 55.7);
  assert.equal(measured.height, 162.5);
  await admin.students.update({ ...person, revision: measured.revision });
  assert.deepEqual(
    await first(
      "SELECT height,weight FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE r.student_id=?",
      y,
    ),
    { height: null, weight: null },
  );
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
  const promotion = (await admin.promotions.list({ studentId, sort: "desc" }))
    .items[0];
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
