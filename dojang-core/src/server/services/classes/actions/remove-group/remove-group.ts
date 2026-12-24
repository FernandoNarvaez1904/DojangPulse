import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const classesRemoveGroupInput = z.strictObject({
  classId: publicId,
  groupId: publicId,
});
export async function classesRemoveGroup(
  c: Context,
  input: z.output<typeof classesRemoveGroupInput>,
) {
  allow(c, "staff");
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

  return write(c, "classes.removeGroup", i.classId, [
    stmt(
      c,
      "DELETE FROM @classSessionGroup WHERE group_id=? AND session_id IN(SELECT id FROM @classSession WHERE public_id=? AND state='scheduled')",
      i.groupId,
      i.classId,
    ),
    guard(c),
  ]);
}
