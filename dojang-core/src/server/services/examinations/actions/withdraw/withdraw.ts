import {
  type Context,
  z,
  allow,
  student,
  person,
  write,
  stmt,
  guard,
  name,
} from "../../../core";
import { publicId } from "../../../identity";
import { notice, voidCharges } from "../../../exam";
import { openExam } from "../../../exam-calendar";
export const examinationsWithdrawInput = z.strictObject({
  examId: publicId,
  studentId: student,
  reason: name,
});
export async function examinationsWithdraw(
  c: Context,
  i: z.output<typeof examinationsWithdrawInput>,
) {
  allow(c);
  const p = await person(c, i.studentId);
  return write(
    c,
    "examinations.withdraw",
    i.examId,
    [
      openExam(c, i.examId),
      ...voidCharges(c, i.examId, i.reason, p),
      notice(c, i.examId, "withdrawn", p),
      stmt(
        c,
        "DELETE FROM @exam_candidate WHERE exam_id=? AND student_id=? AND promotion_id IS NULL",
        i.examId,
        p,
      ),
      guard(c),
    ],
    i.reason,
  );
}
