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

export const classesAssignGroupInput = z.strictObject({
  classId: id,
  groupId: amount,
});
export async function classesAssignGroup(
  c: Context,
  i: z.output<typeof classesAssignGroupInput>,
) {
  allow(c, "staff");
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
