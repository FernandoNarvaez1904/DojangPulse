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
export const examinationsRemoveExaminerInput = z.strictObject({
  examId: publicId,
  coachId: student,
});
export async function examinationsRemoveExaminer(
  c: Context,
  i: z.output<typeof examinationsRemoveExaminerInput>,
) {
  allow(c);
  const coach = await person(c, i.coachId);
  return write(c, "examinations.removeExaminer", i.examId, [
    openExam(c, i.examId),
    guard(
      c,
      `EXISTS(SELECT 1 FROM @examination e WHERE public_id=? AND ${noResults})`,
      i.examId,
    ),
    stmt(
      c,
      "DELETE FROM @examiner WHERE exam_id=? AND coach_id=?",
      i.examId,
      coach,
    ),
    guard(c),
  ]);
}
