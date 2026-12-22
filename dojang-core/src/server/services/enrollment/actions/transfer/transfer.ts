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

export const enrollmentTransferInput = z.strictObject({
  studentId: student,
  groupId: amount,
  target: amount,
});
export async function enrollmentTransfer(
  c: Context,
  i: z.output<typeof enrollmentTransferInput>,
) {
  allow(c, "staff");
  const p = await person(c, i.studentId);
  return write(c, "enrollment.transfer", i.studentId, [
    stmt(
      c,
      "UPDATE @personGroup SET removed_at=? WHERE personId=? AND groupId=? AND removed_at IS NULL",
      Date.now(),
      p,
      i.groupId,
    ),
    guard(c),
    stmt(
      c,
      "INSERT INTO @personGroup(personId,groupId) SELECT ?,id FROM @groups WHERE id=? AND archived_at IS NULL",
      p,
      i.target,
    ),
    guard(c),
  ]);
}
