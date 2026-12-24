import { type Context, z, student, rows } from "../../../core";
import { milestoneStudent } from "../../../milestone";
import { ordered, order } from "../../../browse";
export const milestonesListBadgesInput = z.strictObject({
  studentId: student,
  ...ordered,
});
export async function milestonesListBadges(
  c: Context,
  i: z.output<typeof milestonesListBadgesInput>,
) {
  const p = await milestoneStudent(c, i.studentId);
  return rows(
    c,
    `SELECT b.public_id,b.milestone_id,m.name,m.metric,b.value,m.target,b.period_start,b.period_end,b.recorded_at
 FROM @badge b JOIN @milestone m ON m.public_id=b.milestone_id WHERE b.student_id=? AND NOT EXISTS(SELECT 1 FROM @badge_revocation WHERE badge_id=b.public_id)
 ORDER BY b.recorded_at ${order(i.sort)},b.public_id LIMIT ? OFFSET ?`,
    p,
    i.limit + 1,
    c.position ?? 0,
  );
}
