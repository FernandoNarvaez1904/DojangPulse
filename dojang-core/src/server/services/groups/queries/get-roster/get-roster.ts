import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, page, rows } from "../../../core";

export const groupsGetRosterInput = z.strictObject({
  groupId: publicId,
  ...page,
});
export async function groupsGetRoster(
  c: Context,
  input: z.output<typeof groupsGetRosterInput>,
) {
  allow(c, "staff");
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

  return rows(
    c,
    "SELECT p.id,firstName,lastName,student_id FROM @persons p JOIN @registration ON person_id=p.id JOIN @personGroup ON personId=p.id WHERE groupId=? AND removed_at IS NULL AND p.archived_at IS NULL AND p.id>? ORDER BY p.id LIMIT ?",
    i.groupId,
    c.position ?? 0,
    i.limit + 1,
  );
}
