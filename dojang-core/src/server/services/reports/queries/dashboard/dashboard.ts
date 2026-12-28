import { type Context, z, allow, one } from "../../../core";
export const reportsDashboardInput = z.strictObject({});
export async function reportsDashboard(
  c: Context,
  _input: z.output<typeof reportsDashboardInput>,
) {
  allow(c);

  return one(
    c,
    "SELECT (SELECT count(*) FROM @persons WHERE archived_at IS NULL) activeStudents,(SELECT count(*) FROM @classSession WHERE state='scheduled' AND archived_at IS NULL AND start_time>=?) upcomingClasses",
    Date.now(),
  );
}
