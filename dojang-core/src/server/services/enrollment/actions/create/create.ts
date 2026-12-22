import {
  type Context,
  allow,
  z,
  id,
  student,
  amount,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const enrollmentCreateInput = z.strictObject({
  studentId: student,
  groupId: amount,
});
export async function enrollmentCreate(
  c: Context,
  i: z.output<typeof enrollmentCreateInput>,
) {
  allow(c, "staff");
  const p = await person(c, i.studentId);
  return write(c, "enrollment.create", i.studentId, [
    stmt(
      c,
      "INSERT INTO @personGroup(personId,groupId) SELECT ?,id FROM @groups WHERE id=? AND archived_at IS NULL",
      p,
      i.groupId,
    ),
    guard(c),
  ]);
}
