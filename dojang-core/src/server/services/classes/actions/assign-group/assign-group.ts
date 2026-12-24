import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const classesAssignGroupInput = z.strictObject({
  classId: publicId,
  groupId: publicId,
});
export async function classesAssignGroup(
  c: Context,
  input: z.output<typeof classesAssignGroupInput>,
) {
  allow(c, "staff");
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

  return write(c, "classes.assignGroup", i.classId, [
    stmt(
      c,
      "INSERT INTO @classSessionGroup(group_id,session_id) SELECT ?,id FROM @classSession WHERE public_id=? AND state='scheduled'",
      i.groupId,
      i.classId,
    ),
    guard(c),
  ]);
}
