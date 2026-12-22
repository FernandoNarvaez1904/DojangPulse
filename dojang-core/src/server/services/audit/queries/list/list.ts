import { type Context, allow, z, id, page, rows } from "../../../core";

export const auditListInput = z.strictObject({
  ...page,
  subject: id.optional(),
});
export async function auditList(
  c: Context,
  i: z.output<typeof auditListInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT * FROM @audit_event WHERE id>? AND (? IS NULL OR subject=?) ORDER BY id LIMIT ?",
    i.after,
    i.subject ?? null,
    i.subject ?? null,
    i.limit,
  );
}
