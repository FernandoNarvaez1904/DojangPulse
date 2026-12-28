import { type Context, z, allow, rows } from "../../../core";
import { publicId } from "../../../identity";
import { range, order, dates } from "../../../browse";
import { examInfo } from "../../../exam";
export const examinationsListInput = z.strictObject({
  ...range,
  seriesId: publicId.optional(),
  state: z.enum(["scheduled", "completed", "cancelled"]).optional(),
});
export async function examinationsList(
  c: Context,
  i: z.output<typeof examinationsListInput>,
) {
  allow(c);
  return (
    await rows(
      c,
      `SELECT e.* FROM @examination e WHERE date BETWEEN ? AND ? AND (? IS NULL OR series_id=?) AND (? IS NULL OR state=?) ORDER BY date ${order(i.sort)},public_id LIMIT ? OFFSET ?`,
      ...dates(i),
      i.seriesId ?? null,
      i.seriesId ?? null,
      i.state ?? null,
      i.state ?? null,
      i.limit + 1,
      c.position ?? 0,
    )
  ).map(examInfo);
}
