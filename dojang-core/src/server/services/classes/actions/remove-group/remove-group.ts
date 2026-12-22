import {
  type Context,
  allow,
  z,
  id,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const classesRemoveGroupInput = z.strictObject({
  classId: id,
  groupId: amount,
});
export async function classesRemoveGroup(
  c: Context,
  i: z.output<typeof classesRemoveGroupInput>,
) {
  allow(c, "staff");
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
