import { type Context, z, allow } from "../../../core";
import { publicId } from "../../../identity";
import { activeRule, completedPeriod, issueBadges } from "../../../milestone";
import { examDate } from "../../../exam-calendar";
export const milestonesEvaluateInput = z.strictObject({
  milestoneId: publicId,
  periodEnd: examDate,
});
export async function milestonesEvaluate(
  c: Context,
  i: z.output<typeof milestonesEvaluateInput>,
) {
  allow(c);
  const rule = await activeRule(c, i.milestoneId);
  const { period, zone } = await completedPeriod(c, rule, i.periodEnd);
  return issueBadges(c, rule, period, zone);
}
