import { range, order, times } from "../../../browse";
import { type Context, allow, z, id, rows } from "../../../core";

export const auditListInput = z.strictObject({
  ...range,
  subject: id.optional(),
});
export async function auditList(
  c: Context,
  i: z.output<typeof auditListInput>,
) {
  allow(c);
  return rows(
    c,
    `SELECT * FROM @audit_event WHERE recorded_at>=? AND recorded_at<? AND (? IS NULL OR subject=?) ORDER BY recorded_at ${order(i.sort)},id ${order(i.sort)} LIMIT ? OFFSET ?`,
    ...(await times(c, i)),
    i.subject ?? null,
    i.subject ?? null,
    i.limit + 1,
    c.position ?? 0,
  );
}
