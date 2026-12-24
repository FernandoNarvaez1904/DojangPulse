import { type Context, z, allow, rows } from "../../../core";

export const auditGetJobHealthInput = z.strictObject({});
export async function auditGetJobHealth(
  c: Context,
  i: z.output<typeof auditGetJobHealthInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT kind,count(*) pending,sum(attempts>=6) exhausted,min(created_at) oldestPendingAt FROM @outbox_event WHERE completed_at IS NULL GROUP BY kind ORDER BY kind",
  );
}
