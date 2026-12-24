import {
  type Context,
  z,
  allow,
  fail,
  one,
  student,
  person,
  settings,
  write,
  stmt,
  guard,
  ulid,
  name,
} from "../../../core";
import { publicId } from "../../../identity";
import { examinerId, panelGuard, notice, examInfo } from "../../../exam";
import { eligibility, promotionGuard, creditCycles } from "../../../academic";
import { schoolToday } from "../../../exam-calendar";
export const examinationsRecordResultInput = z.strictObject({
  examId: publicId,
  studentId: student,
  coachId: student,
  passed: z.boolean(),
  observations: name.optional(),
});
export async function examinationsRecordResult(
  c: Context,
  i: z.output<typeof examinationsRecordResultInput>,
) {
  allow(c, "coach");
  const coach = await examinerId(c, i.examId, i.coachId);
  const p = await person(c, i.studentId);
  const entry = await one(
    c,
    `SELECT e.*,a.from_rank,a.to_rank,t.name target,p.firstName||' '||p.lastName student,
    x.firstName||' '||x.lastName examiner FROM @examination e JOIN @exam_candidate a ON a.exam_id=e.public_id
    JOIN @ranks t ON t.id=a.to_rank JOIN @persons p ON p.id=a.student_id JOIN @persons x ON x.id=?
    WHERE e.public_id=? AND e.state='scheduled' AND a.student_id=? AND a.promotion_id IS NULL`,
    coach,
    i.examId,
    p,
  );
  if (String(entry.date) > (await schoolToday(c))) fail();
  const from = Number(entry.from_rank),
    to = Number(entry.to_rank);
  const evaluation = await eligibility(c, p, to, String(entry.date));
  if (i.passed && !evaluation.eligible) fail();
  const { rubric } = examInfo(entry);
  let finalScore: number | null = null;
  if (rubric) {
    const grades = await one(
      c,
      `SELECT count(*) submitted,sum(weighted) points,(SELECT count(*) FROM @examiner WHERE exam_id=?) panel
   FROM @exam_grade WHERE exam_id=? AND student_id=?`,
      i.examId,
      i.examId,
      p,
    );
    if (!grades.submitted || grades.submitted !== grades.panel) fail();
    finalScore = Math.round(Number(grades.points) / Number(grades.panel));
    if (i.passed && finalScore < rubric.passingScore * 100) fail();
  }
  const id = ulid();
  const certificate = i.passed
    ? JSON.stringify({
        id,
        school: (await settings(c)).name,
        student: entry.student,
        examiner: entry.examiner,
        target: entry.target,
        date: entry.date,
      })
    : null;
  return write(c, "examinations.recordResult", i.examId, [
    panelGuard(c, i.examId, coach),
    ...(!c.roles.includes("admin")
      ? [
          guard(
            c,
            "EXISTS(SELECT 1 FROM @permission_grant WHERE user_id=? AND permission='promotions.approve')",
            c.userId,
          ),
        ]
      : []),
    promotionGuard(c, from, to, i.passed, evaluation),
    guard(
      c,
      `EXISTS(SELECT 1 FROM @examination e JOIN @exam_candidate a ON a.exam_id=e.public_id
    WHERE e.public_id=? AND e.state='scheduled' AND e.revision=? AND a.student_id=? AND a.from_rank=? AND a.to_rank=? AND a.promotion_id IS NULL)`,
      i.examId,
      Number(entry.revision),
      p,
      from,
      to,
    ),
    ...(rubric
      ? [
          guard(
            c,
            `(SELECT count(*) FROM @examiner WHERE exam_id=?)=(SELECT count(*) FROM @exam_grade WHERE exam_id=? AND student_id=?)
    AND (SELECT round(avg(weighted)) FROM @exam_grade WHERE exam_id=? AND student_id=?)=?`,
            i.examId,
            i.examId,
            p,
            i.examId,
            p,
            finalScore,
          ),
        ]
      : []),
    stmt(
      c,
      `INSERT INTO @rankPromotion(public_id,studentId,coachId,fromRank,toRank,success,observations)
    SELECT ?,id,?,?,?,?,? FROM @persons WHERE id=? AND currentRank=? AND archived_at IS NULL`,
      id,
      coach,
      from,
      to,
      Number(i.passed),
      i.observations ?? null,
      p,
      from,
    ),
    guard(c),
    stmt(
      c,
      "UPDATE @exam_candidate SET promotion_id=(SELECT id FROM @rankPromotion WHERE public_id=?),certificate=?,final_score=? WHERE exam_id=? AND student_id=? AND promotion_id IS NULL",
      id,
      certificate,
      finalScore,
      i.examId,
      p,
    ),
    guard(c),
    creditCycles(c, id, evaluation),
    notice(c, i.examId, "result", p),
    stmt(c, "SELECT ? AS public_id", id),
  ]);
}
