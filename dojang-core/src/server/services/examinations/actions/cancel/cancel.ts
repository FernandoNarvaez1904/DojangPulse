import {
  type Context,
  z,
  allow,
  stmt,
  write,
  guard,
  name,
} from "../../../core";
import { publicId } from "../../../identity";
import { revision, schoolToday, noResults } from "../../../exam-calendar";
import { notice, voidCharges } from "../../../exam";
export const examinationsCancelInput = z.strictObject({
  examId: publicId,
  revision,
  reason: name,
});
export async function examinationsCancel(
  c: Context,
  i: z.output<typeof examinationsCancelInput>,
) {
  allow(c);
  return write(
    c,
    "examinations.cancel",
    i.examId,
    [
      stmt(
        c,
        `UPDATE @examination AS e SET state='cancelled',revision=revision+1 WHERE public_id=? AND revision=? AND date>=? AND state='scheduled' AND ${noResults} AND NOT EXISTS(SELECT 1 FROM @exam_grade WHERE exam_id=e.public_id)`,
        i.examId,
        i.revision,
        await schoolToday(c),
      ),
      guard(c),
      ...voidCharges(c, i.examId, i.reason),
      notice(c, i.examId, "cancelled"),
    ],
    i.reason,
  );
}
