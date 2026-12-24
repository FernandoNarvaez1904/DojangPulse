import { type Context, allow, z, id, page, rows } from "../../../core";

export const auditGetUserActivityInput = z.strictObject({ id, ...page });
export async function auditGetUserActivity(
  c: Context,
  i: z.output<typeof auditGetUserActivityInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT * FROM @audit_event WHERE actor_id=? AND id>? ORDER BY id LIMIT ?",
    i.id,
    c.position ?? 0,
    i.limit + 1,
  );
}
