import { type Context, z, allow, stmt, write, guard } from "../../../core";
import { publicId } from "../../../identity";
import { revision, schoolToday } from "../../../exam-calendar";
export const examinationsCloseInput = z.strictObject({
  examId: publicId,
  revision,
});
export async function examinationsClose(
  c: Context,
  i: z.output<typeof examinationsCloseInput>,
) {
  allow(c);
  return write(c, "examinations.close", i.examId, [
    stmt(
      c,
      `UPDATE @examination AS e SET state='completed',revision=revision+1 WHERE public_id=? AND revision=? AND date<=? AND state='scheduled'
 AND NOT EXISTS(SELECT 1 FROM @exam_candidate WHERE exam_id=e.public_id AND promotion_id IS NULL)`,
      i.examId,
      i.revision,
      await schoolToday(c),
    ),
    guard(c),
  ]);
}
