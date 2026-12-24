import { type Context, z, allow, rows } from "../../../core";
import { ordered, order } from "../../../browse";
export const milestonesListInput = z.strictObject({
  ...ordered,
  archived: z.boolean().default(false),
});
export async function milestonesList(
  c: Context,
  i: z.output<typeof milestonesListInput>,
) {
  allow(c, "staff", "coach", "student", "guardian");
  if (i.archived) allow(c, "staff");
  return rows(
    c,
    `SELECT * FROM @milestone WHERE (archived_at IS NOT NULL)=? ORDER BY name ${order(i.sort)},public_id LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.limit + 1,
    c.position ?? 0,
  );
}
