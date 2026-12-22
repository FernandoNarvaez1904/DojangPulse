import { type Context, allow, z, id, amount, page, rows } from "../../../core";

export const groupsGetRosterInput = z.strictObject({
  groupId: amount,
  ...page,
});
export async function groupsGetRoster(
  c: Context,
  i: z.output<typeof groupsGetRosterInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT p.id,firstName,lastName,student_id FROM @persons p JOIN @registration ON person_id=p.id JOIN @personGroup ON personId=p.id WHERE groupId=? AND removed_at IS NULL AND p.archived_at IS NULL AND p.id>? ORDER BY p.id LIMIT ?",
    i.groupId,
    i.after,
    i.limit,
  );
}
