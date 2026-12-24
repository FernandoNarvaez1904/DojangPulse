import { type Context, z, student, person, rows } from "../../../core";
import { publicId } from "../../../identity";
import { readExam } from "../../../exam";
import { ordered, order } from "../../../browse";
export const examinationsGetGradesInput = z.strictObject({
  examId: publicId,
  studentId: student,
  ...ordered,
});
export async function examinationsGetGrades(
  c: Context,
  i: z.output<typeof examinationsGetGradesInput>,
) {
  await readExam(c, i.examId);
  return (
    await rows(
      c,
      `SELECT coach_id,scores,weighted/100.0 score,recorded_at FROM @exam_grade WHERE exam_id=? AND student_id=? ORDER BY coach_id ${order(i.sort)} LIMIT ? OFFSET ?`,
      i.examId,
      await person(c, i.studentId),
      i.limit + 1,
      c.position ?? 0,
    )
  ).map((r) => ({ ...r, scores: JSON.parse(String(r.scores)) }));
}
