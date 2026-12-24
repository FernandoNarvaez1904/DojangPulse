import {
  type Context,
  z,
  allow,
  student,
  person,
  write,
  stmt,
  guard,
} from "../../../core";
import { publicId } from "../../../identity";
import { openExam, noResults } from "../../../exam-calendar";
export const examinationsAssignExaminerInput = z.strictObject({
  examId: publicId,
  coachId: student,
});
export async function examinationsAssignExaminer(
  c: Context,
  i: z.output<typeof examinationsAssignExaminerInput>,
) {
  allow(c);
  const coach = await person(c, i.coachId);
  return write(c, "examinations.assignExaminer", i.examId, [
    openExam(c, i.examId),
    guard(
      c,
      `EXISTS(SELECT 1 FROM @examination e WHERE public_id=? AND ${noResults})`,
      i.examId,
    ),
    stmt(
      c,
      "INSERT INTO @examiner(exam_id,coach_id) SELECT ?,id FROM @persons WHERE id=? AND isCoach=1 AND archived_at IS NULL",
      i.examId,
      coach,
    ),
    guard(c),
  ]);
}
