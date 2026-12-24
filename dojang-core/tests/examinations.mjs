import assert from "node:assert/strict";
import { Temporal } from "@js-temporal/polyfill";
import { PDFDocument } from "pdf-lib";
import { writeFileSync } from "node:fs";
import { cycleDate } from "../src/server/services/exam-calendar.ts";

export async function examinations({
  admin,
  staff,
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
    "UPDATE @user SET role=id,email_verified=1 WHERE id IN ('student','coach')",
  );
  await admin.progress.recordEvaluation({
    studentId,
    requirementId: req.id,
    level: 4,
  });
  assert.equal(cycleDate("2028-01-31", 1, 2), "2028-02-29");
  assert.equal(cycleDate("2028-01-31", 1, 3), "2028-03-31");
  const plan = { name: "Ciclo", firstDate: date, intervalMonths: 4 };
  await assert.rejects(staff.examinations.createSeries(plan));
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
      coachId: teacher,
      from,
      to,
      passed: true,
    }),
  );
  const rubric = {
    passingScore: 70,
    criteria: [
      { name: "Técnica", weight: 60 },
      { name: "Poomsae", weight: 40 },
    ],
  };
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
    feeMinor: 2400,
    rubric,
  });
  const second = (
    await admin.instructors.create({ ...profile, firstName: "Second" })
  ).studentId;
  const assignment = { examId, coachId: teacher };
  await exams.assignExaminer(assignment);
  await exams.removeExaminer(assignment);
  await exams.assignExaminer(assignment);
  await exams.assignExaminer({ examId, coachId: second });
  assert.equal((await coach.examinations.get({ examId })).examiners.length, 2);
  await assert.rejects(
    api("coach", "stranger").examinations.getRoster({ examId }),
  );
  const reg = { examId, studentId, to, membershipId: member.id };
  await assert.rejects(exams.register({ ...reg, membershipId: undefined }));
  const { feeId } = await staff.examinations.register(reg);
  await assert.rejects(exams.register(reg));
  assert.equal(
    (await first("SELECT count(*) n FROM @fee WHERE source LIKE 'exam:%'")).n,
    1,
  );
  assert.equal((await staff.fees.get({ id: feeId })).outstanding, 2400);
  await admin.fees.generate({
    membershipId: member.id,
    period: date.slice(0, 7),
  });
  assert.equal(
    (
      await first(
        "SELECT count(*) n FROM @fee WHERE membership_id=(SELECT id FROM @membership WHERE public_id=?) AND period=?",
        member.id,
        date.slice(0, 7),
      )
    ).n,
    2,
  );
  const receipt = await staff.payments.record({
    feeId,
    method: "cash",
    amount: 2400,
    idempotencyKey: "exam-1",
  });
  assert.ok(
    (
      await staff.receipts.get({ studentId, receiptId: receipt.receiptId })
    ).source.startsWith("exam:"),
  );
  await assert.rejects(exams.cancel({ examId, revision: 1, reason }));
  await assert.rejects(exams.withdraw({ examId, studentId, reason }));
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
  const grade = { ...assignment, studentId, scores: [95, 80] };
  await assert.rejects(coach.examinations.grade({ ...grade, coachId: second }));
  await assert.rejects(coach.examinations.grade({ ...grade, scores: [100] }));
  assert.equal((await coach.examinations.grade(grade)).score, 89);
  await assert.rejects(coach.examinations.grade(grade));
  assert.equal(
    (await exams.getGrades({ examId, studentId })).items[0].score,
    89,
  );
  const result = { ...assignment, studentId, passed: true };
  await assert.rejects(exams.recordResult(result));
  await exams.grade({ ...grade, coachId: second, scores: [90, 90] });
  assert.equal(
    (await check()).cyclesReached,
    1,
    "one-off and future dates do not grant credit",
  );
  await assert.rejects(exams.recordResult(result));
  await exams.setRule({ ...rule, revision: 1, minimumCycles: 1 });
  assert.equal((await check()).eligible, true);
  await assert.rejects(
    admin.promotions.complete({
      studentId,
      coachId: teacher,
      from,
      to,
      passed: true,
    }),
  );
  await assert.rejects(coach.examinations.recordResult(result));
  await admin.accounts.grantPermission({
    userId: "coach",
    permission: "promotions.approve",
    reason,
  });
  const outcomes = await Promise.allSettled([
    coach.examinations.recordResult(result),
    coach.examinations.recordResult(result),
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
  assert.equal(entry.finalScore, 89.5);
  assert.equal(entry.feeId, feeId);
  assert.equal(
    (await coach.examinations.getRoster({ examId })).items[0].feeId,
    null,
  );
  assert.equal(
    (await student.me.getExaminations({ studentId })).items[0].success,
    true,
  );
  assert.equal(
    (await first("SELECT currentRank FROM @persons WHERE user_id='student'"))
      .currentRank,
    (await first("SELECT id FROM @ranks WHERE public_id=?", to)).id,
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
  const unpaid = await exams.create({ date, name: "Retiro", feeMinor: 400 });
  const cancelledFee = await exams.register({ ...reg, examId: unpaid.id });
  await exams.cancel({ examId: unpaid.id, revision: 1, reason });
  assert.equal(
    (await staff.fees.get({ id: cancelledFee.feeId })).outstanding,
    0,
  );
  const failed = await exams.create({ date, name: "Segundo examen", rubric });
  const attempt = { ...assignment, examId: failed.id };
  await exams.assignExaminer(attempt);
  await exams.register({ examId: failed.id, studentId, to });
  await exams.grade({ ...attempt, studentId, scores: [50, 40] });
  await assert.rejects(
    exams.recordResult({ ...attempt, studentId, passed: true }),
  );
  await exams.recordResult({ ...attempt, studentId, passed: false });
  assert.equal((await student.students.get({ studentId })).currentRank, from);
}

// The historical calendar seeded for the badge tests includes one cancelled cycle,
// one missed cycle, then today's upcoming exam. A one-off also occurs today.
export async function twoCyclePromotion({ admin, teacher, profile, sql }) {
  const ranks = (await admin.ranks.list({ limit: 100 })).items;
  const blue = await admin.ranks.create({ name: "Blue" });
  const red = await admin.ranks.create({ name: "Red" });
  const black = await admin.ranks.create({ name: "Black" });
  await admin.ranks.reorder({
    order: [...ranks.map((r) => r.id), blue.id, red.id, black.id],
  });
  const { studentId } = await admin.students.create({
    ...profile,
    rankId: blue.id,
    firstName: "Cycle",
  });
  await sql(
    "UPDATE @persons SET created_at=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?)",
    Date.now() - 35 * 86400000,
    studentId,
  );
  const exam = admin.examinations;
  await exam.setRule({ from: blue.id, to: red.id, minimumCycles: 2 });
  await exam.setRule({ from: red.id, to: black.id, minimumCycles: 1 });
  const progress = await admin.progress.getEligibility({
    studentId,
    to: red.id,
  });
  assert.equal(progress.cyclesReached, 2);
  assert.equal(progress.eligible, true);
  const today = Temporal.Now.plainDateISO("America/Managua").toString();
  const list = await exam.list({
    startDate: today,
    endDate: today,
    state: "scheduled",
  });
  const examId = list.items.find((e) => e.seriesId).id;
  await exam.assignExaminer({ examId, coachId: teacher });
  await exam.register({ examId, studentId, to: red.id });
  const result = await exam.recordResult({
    examId,
    studentId,
    coachId: teacher,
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
