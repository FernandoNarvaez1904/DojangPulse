import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, page, rows } from "../../../core";

export const auditGetVersionsInput = z.strictObject({
  kind: z.enum(["ranks", "rankRequirement", "membership", "schedule"]),
  subject: publicId,
  ...page,
});
export async function auditGetVersions(
  c: Context,
  i: z.output<typeof auditGetVersionsInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT id,kind,? AS subject,snapshot,actor,recorded_at FROM @entity_version WHERE kind=? AND subject=? ORDER BY recorded_at DESC,id DESC LIMIT ? OFFSET ?",
    i.subject,
    i.kind,
    i.kind + "-" + (await resolveId(c, i.kind, i.subject)),
    i.limit + 1,
    c.position ?? 0,
  );
}
