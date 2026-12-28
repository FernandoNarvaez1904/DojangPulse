import { isShinsa } from "../../../../../lib/shinsa";
import {
  type Context,
  z,
  student,
  person,
  write,
  stmt,
  guard,
  fail,
} from "../../../core";
import { publicId } from "../../../identity";
import { examInfo, readExam } from "../../../exam";
import { schoolToday } from "../../../exam-calendar";
export const examinationsGradeInput = z.strictObject({
  examId: publicId,
  studentId: student,
  scores: z.array(z.number().int().min(0).max(100)).min(1).max(12),
});
export async function examinationsGrade(
  c: Context,
  i: z.output<typeof examinationsGradeInput>,
) {
  const p = await person(c, i.studentId);
  const exam = await readExam(c, i.examId);
  const { rubric } = examInfo(exam);
  if (!rubric || i.scores.length !== rubric.criteria.length)
    fail("BAD_REQUEST");
  const official = isShinsa(rubric);
  if (
    official &&
    i.scores.some((score, k) => score > rubric.criteria[k]!.weight)
  )
    fail("BAD_REQUEST");
  const score = official
    ? 100 * i.scores.reduce((sum, v) => sum + v, 0)
    : rubric.criteria.reduce(
        (sum, item, k) => sum + item.weight * i.scores[k]!,
        0,
      );
  return write(c, "examinations.grade", i.examId, [
    guard(
      c,
      `EXISTS(SELECT 1 FROM @examination e JOIN @exam_candidate a ON a.exam_id=e.public_id JOIN @persons p ON p.id=a.student_id
 WHERE e.public_id=? AND e.state='scheduled' AND e.revision=? AND e.date<=? AND a.student_id=? AND a.promotion_id IS NULL AND p.currentRank=a.from_rank AND p.archived_at IS NULL)`,
      i.examId,
      Number(exam.revision),
      await schoolToday(c),
      p,
    ),
    stmt(
      c,
      "INSERT INTO @exam_grade(exam_id,student_id,scores,weighted) VALUES(?,?,?,?) RETURNING weighted/100.0 AS score",
      i.examId,
      p,
      JSON.stringify(i.scores),
      score,
    ),
  ]);
}
