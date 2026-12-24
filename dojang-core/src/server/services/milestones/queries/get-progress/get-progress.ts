import { type Context, z, student } from "../../../core";
import { publicId } from "../../../identity";
import { activeRule, milestoneStudent, progressFor } from "../../../milestone";
import { examDate } from "../../../exam-calendar";
export const milestonesGetProgressInput = z.strictObject({
  milestoneId: publicId,
  studentId: student,
  date: examDate.optional(),
});
export async function milestonesGetProgress(
  c: Context,
  i: z.output<typeof milestonesGetProgressInput>,
) {
  const p = await milestoneStudent(c, i.studentId);
  return progressFor(c, await activeRule(c, i.milestoneId), p, i.date);
}
