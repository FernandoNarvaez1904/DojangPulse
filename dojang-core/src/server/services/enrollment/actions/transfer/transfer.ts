import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const enrollmentTransferInput = z.strictObject({
  studentId: student,
  groupId: publicId,
  target: publicId,
});
export async function enrollmentTransfer(
  c: Context,
  input: z.output<typeof enrollmentTransferInput>,
) {
  allow(c, "staff");
  const i = {
    ...input,
    groupId: await resolveId(c, "groups", input.groupId),
    target: await resolveId(c, "groups", input.target),
  };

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
