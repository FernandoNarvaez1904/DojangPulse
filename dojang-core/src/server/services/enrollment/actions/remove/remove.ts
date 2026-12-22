import {
  type Context,
  allow,
  z,
  student,
  amount,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const enrollmentRemoveInput = z.strictObject({
  studentId: student,
  groupId: amount,
});
export async function enrollmentRemove(
  c: Context,
  i: z.output<typeof enrollmentRemoveInput>,
) {
  allow(c, "staff");
  const p = await person(c, i.studentId);
  return write(c, "enrollment.remove", i.studentId, [
    stmt(
      c,
      "UPDATE @personGroup SET removed_at=? WHERE personId=? AND groupId=? AND removed_at IS NULL",
      Date.now(),
      p,
      i.groupId,
    ),
    guard(c),
  ]);
}
