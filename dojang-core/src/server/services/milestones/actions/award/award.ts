import { type Context, z, allow, student, person, name } from "../../../core";
import { publicId } from "../../../identity";
import { activeRule, completedPeriod, issueBadges } from "../../../milestone";
import { examDate } from "../../../exam-calendar";
export const milestonesAwardInput = z.strictObject({
  milestoneId: publicId,
  studentId: student,
  periodEnd: examDate,
  reason: name,
});
export async function milestonesAward(
  c: Context,
  i: z.output<typeof milestonesAwardInput>,
) {
  allow(c);
  const p = await person(c, i.studentId);
  const rule = await activeRule(c, i.milestoneId),
    { period, zone } = await completedPeriod(c, rule, i.periodEnd);
  return issueBadges(c, rule, period, zone, { person: p, reason: i.reason });
}
