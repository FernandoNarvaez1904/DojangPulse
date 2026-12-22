import { type Context, allow, z, id, page, rows } from "../../../core";

export const auditGetVersionsInput = z.strictObject({ subject: id, ...page });
export async function auditGetVersions(
  c: Context,
  i: z.output<typeof auditGetVersionsInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT * FROM @entity_version WHERE subject=? ORDER BY recorded_at DESC LIMIT ? OFFSET ?",
    i.subject,
    i.limit,
    i.after,
  );
}
