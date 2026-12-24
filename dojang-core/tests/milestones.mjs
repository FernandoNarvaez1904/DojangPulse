import assert from "node:assert/strict";
import { Temporal } from "@js-temporal/polyfill";
import { ulid } from "ulid";

export async function milestones({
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
}) {
  const m = admin.milestones;
  const first = async (q, ...args) => (await sql(q, ...args)).results[0];
  const zone = "America/Managua",
    today = Temporal.Now.plainDateISO(zone);
  const day = (n) => today.subtract({ days: n }).toString();
  const instant = (n) =>
    today
      .subtract({ days: n })
      .toZonedDateTime({ timeZone: zone, plainTime: "10:00" })
      .epochMilliseconds;
  const p = (await first("SELECT id FROM @persons WHERE user_id='student'")).id;
  const trainer = (await first("SELECT id FROM @persons WHERE user_id='coach'"))
    .id;
  const lesson = async (n, status, state = "completed") => {
    const id = (
      await first(
        "INSERT INTO @classSession(start_time,end_time,coach_id,state) VALUES(?,?,?,?) RETURNING id",
        instant(n),
        instant(n) + 3600000,
        trainer,
        state,
      )
    ).id;
    await sql(
      "INSERT INTO @class_roster(session_id,person_id) VALUES(?,?)",
      id,
      p,
    );
    await sql(
      "INSERT INTO @attendance(session_id,person_id,status) VALUES(?,?,?)",
      id,
      p,
      status,
    );
  };
  await lesson(28, "present");
  await lesson(27, "absent");
  await lesson(18, "present");
  await lesson(17, "excused");
  await lesson(16, "absent", "cancelled");
  await lesson(9, "present");
  const base = {
    name: "Asistencia perfecta",
    metric: "attendancePercent",
    target: 100,
    window: "days",
    length: 10,
    startsOn: day(30),
    repeatable: true,
  };
  const create = async (opts) => (await m.create({ ...base, ...opts })).id;
  const progress = (milestoneId, n) =>
    student.milestones.getProgress({ milestoneId, studentId, date: day(n) });
  const evaluate = (milestoneId, n) =>
    m.evaluate({ milestoneId, periodEnd: day(n) });
  await assert.rejects(student.milestones.create(base));
  await assert.rejects(create({ target: 101 }));
  await assert.rejects(create({ metric: "level" }));
  const perfect = await create({});
  assert.ok((await student.milestones.list({})).items[0].repeatable);
  assert.equal((await progress(perfect, 29)).value, 50);
  assert.equal((await progress(perfect, 18)).value, 100);
  assert.equal((await progress(perfect, 18)).met, true);
  await assert.rejects(
    api("student", "stranger").milestones.getProgress({
      milestoneId: perfect,
      studentId,
    }),
  );
  await assert.rejects(evaluate(perfect, 0));
  await assert.rejects(evaluate(perfect, 2));
  assert.equal((await evaluate(perfect, 21)).count, 0);
  assert.equal((await evaluate(perfect, 11)).count, 1);
  assert.equal((await evaluate(perfect, 11)).count, 0);
  assert.equal((await evaluate(perfect, 1)).count, 1);
  const once = await create({
    name: "Primera clase",
    target: 1,
    metric: "classes",
    repeatable: false,
  });
  const jobs = [];
  await scheduler.scheduled(
    { scheduledTime: Date.now() },
    { DB: client, JOBS: { send: async (j) => jobs.push(j.id) } },
  );
  const job = jobs.find((id) => id.endsWith(once));
  assert.ok(job);
  await execute(env, job);
  await execute(env, job);
  assert.equal(
    (await first("SELECT count(*) n FROM @badge WHERE milestone_id=?", once)).n,
    1,
  );
  assert.equal(
    (
      await first(
        "SELECT processed_through FROM @milestone WHERE public_id=?",
        once,
      )
    ).processed_through,
    day(1),
  );
  assert.equal((await evaluate(once, 11)).count, 0);
  const empty = await create({ startsOn: day(45), length: 5 });
  assert.equal((await progress(empty, 44)).value, 0);
  assert.equal((await evaluate(empty, 41)).count, 0);
  const repetitions = await admin.requirements.create({
    rankId: (await admin.ranks.list({})).items[1].id,
    name: "Kicks",
    level: 10,
    unit: "repetitions",
  });
  const reps = await create({
    metric: "repetitions",
    target: 10,
    requirementId: repetitions.id,
  });
  await sql(
    "INSERT INTO @progress_history(person_id,requirement_id,level,actor,recorded_at) SELECT ?,id,12,'coach',? FROM @rankRequirement WHERE public_id=?",
    p,
    instant(8),
    repetitions.id,
  );
  assert.equal((await evaluate(reps, 1)).count, 1);
  const minutes = await create({ metric: "minutes", target: 60 });
  assert.equal((await progress(minutes, 18)).value, 60);
  const level = await create({
    metric: "level",
    requirementId: req.id,
    target: 3,
  });
  await sql(
    "INSERT INTO @progress_history(person_id,requirement_id,level,actor,recorded_at) SELECT ?,id,4,'coach',? FROM @rankRequirement WHERE public_id=?",
    p,
    instant(12),
    req.id,
  );
  assert.equal((await progress(level, 12)).value, 4);
  assert.equal((await evaluate(level, 11)).count, 1);
  assert.equal((await progress(level, 5)).value, 0);
  const passed = await create({ metric: "passedExams", target: 1 });
  assert.equal(
    (await progress(passed, 0)).value,
    0,
    "corrected promotions and failed exams excluded",
  );
  const monthly = await create({
    window: "months",
    length: 1,
    startsOn: "2024-01-31",
  });
  const leap = await m.getProgress({
    studentId,
    milestoneId: monthly,
    date: "2024-02-29",
  });
  assert.equal(leap.periodStart, "2024-02-29");
  assert.equal(leap.periodEnd, "2024-03-30");
  assert.equal(leap.fullPeriod, false);
  const series = ulid();
  await sql(
    "INSERT INTO @exam_series(public_id,name,first_date,interval_months,end_date) VALUES(?,?,?,1,?)",
    series,
    "Histórico",
    day(40),
    day(10),
  );
  for (const [cycle, n, state] of [
    [1, 40, "completed"],
    [2, 25, "cancelled"],
    [3, 10, "completed"],
  ])
    await sql(
      "INSERT INTO @examination(public_id,name,series_id,cycle,date,state) VALUES(?,?,?,?,?,?)",
      ulid(),
      "Histórico",
      series,
      cycle,
      day(n),
      state,
    );
  const cycles = await create({
    window: "cycles",
    length: 1,
    metric: "classes",
    target: 1,
    startsOn: day(85),
  });
  const mid = await progress(cycles, 42);
  assert.equal(mid.fullPeriod, false);
  assert.equal((await evaluate(cycles, 40)).count, 0);
  const full = await progress(cycles, 11);
  assert.equal(full.periodStart, day(39));
  assert.equal(full.periodEnd, day(10));
  assert.equal(full.value, 2);
  assert.equal((await evaluate(cycles, 10)).count, 1);
  const manual = await create({
    name: "Espíritu de equipo",
    metric: "manual",
    target: 1,
  });
  const late = await create({ metric: "manual", target: 1, startsOn: day(65) });
  assert.equal(
    (
      await m.award({
        milestoneId: late,
        periodEnd: day(56),
        studentId,
        reason: "Late",
      })
    ).count,
    0,
  );
  const grant = {
    milestoneId: manual,
    periodEnd: day(1),
    studentId,
    reason: "Teamwork",
  };
  await assert.rejects(m.evaluate({ milestoneId: manual, periodEnd: day(1) }));
  await assert.rejects(api("coach", "unknown").milestones.award(grant));
  const start = Date.now() + 120 * 86400000;
  await admin.classes.create({
    coachId: teacher,
    start,
    end: start + 3600000,
    groups: [group.id],
  });
  assert.equal((await coach.milestones.award(grant)).count, 1);
  const badges = await student.milestones.listBadges({ studentId });
  assert.equal(badges.items.filter((x) => x.milestoneId === perfect).length, 2);
  const badge = badges.items.find((x) => x.milestoneId === manual);
  assert.ok(badge);
  await m.revoke({ badgeId: badge.id, reason: "Correction" });
  assert.equal((await progress(manual, 1)).badgeId, null);
  await assert.rejects(sql("DELETE FROM @badge WHERE public_id=?", badge.id));
  await m.archive({ milestoneId: manual });
  await assert.rejects(m.award(grant));
}
