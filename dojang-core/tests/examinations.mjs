import { shinsa } from "../src/lib/shinsa.ts";
const clearance = { honorable: true, principles: true, endorsed: true };
const passing = [9, 9, 9, 9, 18, 13, 13, 9];
async function attendance(sql, studentId, status, days) {
  const start = Date.now() - days * 86400000;
  const id = (
    await sql(
      "INSERT INTO @classSession(start_time,end_time,state) VALUES(?,?,'completed') RETURNING id",
      start,
      start + 3600000,
    )
  ).results[0].id;
  await sql(
    "INSERT INTO @class_roster(session_id,person_id) SELECT ?,person_id FROM @registration WHERE student_id=?",
    id,
    studentId,
  );
  await sql(
    "INSERT INTO @attendance(session_id,person_id,status) SELECT ?,person_id,? FROM @registration WHERE student_id=?",
    id,
    status,
    studentId,
  );
}
import assert from "node:assert/strict";
import { Temporal } from "@js-temporal/polyfill";
import { PDFDocument } from "pdf-lib";
import { writeFileSync } from "node:fs";
import { cycleDate } from "../src/server/services/exam-calendar.ts";

export async function examinations({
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
}) {
  const exams = admin.examinations,
    first = async (q, ...args) => (await sql(q, ...args)).results[0];
  const today = Temporal.Now.plainDateISO("America/Managua"),
    date = today.toString();
  const reason = "Calendar change";
  const from = rank.id,
    to = next.id;
  await sql(
    "UPDATE @persons SET created_at=? WHERE user_id='student'",
    Date.now() - 86400000 * 60,
  );
  await sql(
    "UPDATE @user SET role=id,email_verified=1 WHERE id IN ('student')",
  );
  await admin.progress.recordEvaluation({
    studentId,
    requirementId: req.id,
    level: 4,
  });
  assert.equal(cycleDate("2028-01-31", 1, 2), "2028-02-29");
  assert.equal(cycleDate("2028-01-31", 1, 3), "2028-03-31");
  const plan = { name: "Ciclo", firstDate: date, intervalMonths: 4 };
  await assert.rejects(student.examinations.createSeries(plan));
  const { id: seriesId } = await exams.createSeries(plan);
  await assert.rejects(exams.createSeries(plan));
  assert.equal((await exams.listSeries({})).items[0].id, seriesId);
  const { items: calendar } = await exams.list({ seriesId });
  assert.equal(calendar.length, 10);
  assert.equal(calendar[1].date, today.add({ months: 4 }).toString());
  const page = await exams.list({ seriesId, limit: 1 });
  assert.equal(
    (await exams.list({ seriesId, limit: 1, cursor: page.nextCursor })).items[0]
      .id,
    calendar[1].id,
  );
  await exams.reschedule({
    examId: calendar[1].id,
    date: today.add({ months: 4, days: 1 }).toString(),
    revision: 1,
    reason,
  });
  await assert.rejects(
    exams.cancel({ examId: calendar[1].id, revision: 1, reason }),
  );
  await exams.cancel({ examId: calendar[1].id, revision: 2, reason });
  await exams.endSeries({
    seriesId,
    revision: 1,
    reason,
    endDate: calendar[3].date,
  });
  assert.equal(
    (await exams.list({ seriesId, state: "scheduled" })).items.length,
    3,
  );
  const jobs = [];
  await scheduler.scheduled(
    { scheduledTime: Date.now() },
    { DB: client, JOBS: { send: async (j) => jobs.push(j.id) } },
  );
  const job = jobs.find((id) => id.endsWith(seriesId));
  assert.ok(job);
  await execute(env, job);
  await execute(env, job);
  assert.equal(
    (
      await first(
        "SELECT count(*) n FROM @examination WHERE series_id=?",
        seriesId,
      )
    ).n,
    10,
  );
  const rule = { from, to, minimumCycles: 2 };
  await exams.setRule(rule);
  await assert.rejects(exams.setRule(rule));
  assert.equal((await exams.listRules({})).items[0].fromRank, from);
  const check = () => student.progress.getEligibility({ studentId, to });
  const progress = await check();
  assert.equal(progress.cyclesReached, 1);
  assert.equal(progress.nextCycleDate, calendar[2].date);
  assert.equal(progress.cyclesRemaining, 1);
  assert.equal(progress.eligible, false);
  await assert.rejects(
    admin.promotions.complete({
      studentId,
      from,
      to,
      passed: true,
    }),
  );
  const rubric = shinsa;
  await assert.rejects(exams.createSeries({ ...plan, intervalMonths: 3 }));
  await assert.rejects(
    exams.create({
      name: "Bad",
      date,
      rubric: { ...rubric, passingScore: 70 },
    }),
  );
  await assert.rejects(
    exams.create({
      name: "Bad",
      date,
      rubric: { ...rubric, criteria: [rubric.criteria[0]] },
    }),
  );
  const { id: examId } = await exams.create({
    name: "Examen individual",
    date,
    rubric,
  });
  await assert.rejects(
    api("student", "stranger").examinations.getRoster({ examId }),
  );
  assert.equal((await exams.get({ examId })).id, examId);
  const reg = { examId, studentId, to };
  await admin.examinations.register(reg);
  await assert.rejects(exams.register(reg));
  const trial = { examId: calendar[2].id, studentId, to };
  await exams.register(trial);
  await exams.withdraw({ examId: trial.examId, studentId, reason });
  assert.equal(
    (await exams.getRoster({ examId: trial.examId })).items.length,
    0,
  );
  const file = (kind, actor = ctx) =>
    serve(
      actor,
      bucket,
      new Request(
        env.BETTER_AUTH_URL + "/files/" + kind + "/" + studentId + "/" + examId,
      ),
    );
  await assert.rejects(file("certificate"));
  const sheet = await file("exam-sheet");
  const grade = { examId, studentId, scores: passing };
  assert.deepEqual(
    (await exams.get({ examId: calendar[0].id })).rubric,
    shinsa,
  );
  await assert.rejects(
    exams.grade({ ...grade, scores: [11, ...passing.slice(1)] }),
  );
  await assert.rejects(
    student.progress.getEligibility({ studentId, to, examId }),
  );
  assert.equal(
    (await admin.progress.getEligibility({ studentId, to, examId })).asOf,
    date,
  );
  await assert.rejects(admin.examinations.grade({ ...grade, scores: [100] }));
  assert.equal((await admin.examinations.grade(grade)).score, 89);
  await assert.rejects(admin.examinations.grade(grade));
  assert.equal(
    (await exams.getGrades({ examId, studentId })).items[0].score,
    89,
  );
  const result = { examId, studentId, passed: true, ...clearance };
  await assert.rejects(exams.recordResult(result));
  assert.equal(
    (await check()).cyclesReached,
    1,
    "one-off and future dates do not grant credit",
  );
  await assert.rejects(exams.recordResult(result));
  await exams.setRule({ ...rule, revision: 1, minimumCycles: 1 });
  assert.equal((await check()).eligible, false);
  await sql(
    "UPDATE @persons SET created_at=? WHERE user_id='student'",
    Date.now() - 150 * 86400000,
  );
  for (const [k, status] of [
    "absent",
    "present",
    "present",
    "excused",
  ].entries())
    await attendance(sql, studentId, status, 90 + k);
  assert.equal((await check()).attendancePercent, 75);
  await assert.rejects(exams.recordResult(result));
  await attendance(sql, studentId, "present", 99);
  assert.equal((await check()).attendancePercent, 80);
  assert.equal((await check()).eligible, true);
  for (const key of Object.keys(clearance))
    await assert.rejects(exams.recordResult({ ...result, [key]: false }));
  await assert.rejects(
    admin.promotions.complete({
      studentId,
      from,
      to,
      passed: true,
    }),
  );
  await assert.rejects(student.examinations.recordResult(result));
  const outcomes = await Promise.allSettled([
    admin.examinations.recordResult(result),
    admin.examinations.recordResult(result),
  ]);
  assert.equal(outcomes.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(
    (
      await first(
        "SELECT count(*) n FROM @exam_credit WHERE exam_id=?",
        calendar[0].id,
      )
    ).n,
    1,
  );
  await assert.rejects(
    exams.cancel({ examId: calendar[0].id, revision: 1, reason }),
  );
  const entry = (await exams.getRoster({ examId })).items[0];
  assert.equal(entry.finalScore, 89);
  assert.equal(
    (await student.me.getExaminations({ studentId })).items[0].success,
    true,
  );
  assert.equal(
    (await first("SELECT currentRank FROM @persons WHERE user_id='student'"))
      .currentRank,
    (await first("SELECT id FROM @ranks WHERE code=?", to)).id,
  );
  await assert.rejects(
    api("guardian", "unlinked").me.getExaminations({ studentId }),
  );
  await assert.rejects(
    file("certificate", { ...ctx, roles: ["student"], userId: "stranger" }),
  );
  const certificate = await file("certificate", {
    ...ctx,
    roles: ["student"],
    userId: "student",
  });
  for (const [key, res] of Object.entries({ sheet, certificate })) {
    const bytes = await res.arrayBuffer();
    assert.equal((await PDFDocument.load(bytes)).getPageCount(), 1);
    if (process.env.EXAM_PREVIEW)
      writeFileSync(
        process.env.EXAM_PREVIEW + "/" + key + ".pdf",
        new Uint8Array(bytes),
      );
  }
  await exams.close({ examId, revision: 1 });
  await assert.rejects(exams.cancel({ examId, revision: 2, reason }));
  await assert.rejects(
    sql("UPDATE @exam_candidate SET promotion_id=NULL WHERE exam_id=?", examId),
  );
  const notification = await first(
    "SELECT id FROM @outbox_event WHERE kind='exam.notify' AND json_extract(payload,'$.event')='result'",
  );
  const before = messages.length;
  await execute(env, notification.id);
  await execute(env, notification.id);
  assert.equal(messages.length, before + 1);
  assert.ok(messages.at(-1).text.includes("resultado"));
  await admin.promotions.correct({ promotionId: entry.promotionId, reason });
  await assert.rejects(file("certificate"));
  assert.equal(
    (await student.me.getExaminations({ studentId })).items[0].corrected,
    true,
  );
  const cancelled = await exams.create({ date, name: "Retiro" });
  await exams.register({ ...reg, examId: cancelled.id });
  await exams.cancel({ examId: cancelled.id, revision: 1, reason });
  const low = await exams.create({ date, name: "Resultado de 79 puntos" });
  const lowAttempt = { examId: low.id, studentId };
  await exams.register({ ...lowAttempt, to });
  await exams.grade({ ...lowAttempt, scores: [8, 8, 8, 8, 16, 12, 12, 7] });
  assert.equal((await check()).eligible, true);
  await assert.rejects(
    exams.recordResult({ ...lowAttempt, passed: true, ...clearance }),
  );
  const failed = await exams.create({ date, name: "Segundo examen", rubric });
  const attempt = { examId: failed.id };
  await exams.register({ examId: failed.id, studentId, to });
  await exams.grade({
    ...attempt,
    studentId,
    scores: [10, 10, 10, 10, 15, 15, 15, 10],
  });
  await assert.rejects(
    exams.recordResult({ ...attempt, studentId, passed: true, ...clearance }),
  );
  await exams.recordResult({ ...attempt, studentId, passed: false });
  assert.equal(
    (await check()).requirements.find((r) => r.id === req.id).value,
    4,
  );
  assert.equal((await student.students.get({ studentId })).currentRank, from);
  assert.equal((await check()).eligible, false);
  assert.equal((await check()).readyOn, today.add({ months: 4 }).toString());
  await sql(
    "UPDATE @persons SET created_at=? WHERE user_id='student'",
    Date.now() - 60 * 86400000,
  );
}

// The historical calendar seeded for the badge tests includes one cancelled cycle,
// one missed cycle, then today's upcoming exam. A one-off also occurs today.
export async function twoCyclePromotion({ admin, profile, sql }) {
  const ranks = (await admin.ranks.list({ limit: 100 })).items;
  const [blue, red, black] = ranks.slice(6, 9);
  const { studentId } = await admin.students.create({
    ...profile,
    rankId: blue.id,
    firstName: "Cycle",
  });
  await sql(
    "UPDATE @persons SET created_at=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?)",
    Date.now() - 145 * 86400000,
    studentId,
  );
  await attendance(sql, studentId, "present", 3);
  const exam = admin.examinations;
  await exam.setRule({ from: blue.id, to: red.id, minimumCycles: 2 });
  await exam.setRule({ from: red.id, to: black.id, minimumCycles: 1 });
  const progress = await admin.progress.getEligibility({
    studentId,
    to: red.id,
  });
  assert.equal(progress.cyclesReached, 3);
  assert.equal(progress.eligible, true);
  const today = Temporal.Now.plainDateISO("America/Managua").toString();
  const list = await exam.list({
    startDate: today,
    endDate: today,
    state: "scheduled",
  });
  const examId = list.items.find((e) => e.seriesId).id;
  await exam.register({ examId, studentId, to: red.id });
  await exam.grade({ examId, studentId, scores: [8, 8, 8, 8, 16, 12, 12, 8] });
  const result = await exam.recordResult({
    ...clearance,
    examId,
    studentId,
    passed: true,
  });
  assert.equal(
    (
      await sql(
        "SELECT * FROM @exam_credit WHERE promotion_id=(SELECT id FROM @rankPromotion WHERE public_id=?)",
        result.id,
      )
    ).results.length,
    2,
  );
  const reset = await admin.progress.getEligibility({
    studentId,
    to: black.id,
  });
  assert.equal(reset.cyclesReached, 0);
  assert.equal(reset.cyclesRemaining, 1);
  assert.equal(reset.eligible, false);
  const passed = (await admin.milestones.list({})).items.find(
    (m) => m.metric === "passedExams",
  );
  assert.equal(
    (await admin.milestones.getProgress({ studentId, milestoneId: passed.id }))
      .value,
    1,
  );
}
