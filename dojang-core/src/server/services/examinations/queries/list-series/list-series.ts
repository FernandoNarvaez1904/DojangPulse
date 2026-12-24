import { type Context, z, allow, rows } from "../../../core";
import { ordered, order } from "../../../browse";
import { examInfo } from "../../../exam";
export const examinationsListSeriesInput = z.strictObject({ ...ordered });
export async function examinationsListSeries(
  c: Context,
  i: z.output<typeof examinationsListSeriesInput>,
) {
  allow(c, "staff", "coach");
  return (
    await rows(
      c,
      `SELECT * FROM @exam_series ORDER BY first_date ${order(i.sort)},public_id LIMIT ? OFFSET ?`,
      i.limit + 1,
      c.position ?? 0,
    )
  ).map(examInfo);
}
