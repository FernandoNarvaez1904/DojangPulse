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

export const enrollmentRemoveInput = z.strictObject({
  studentId: student,
  groupId: publicId,
});
export async function enrollmentRemove(
  c: Context,
  input: z.output<typeof enrollmentRemoveInput>,
) {
  allow(c, "staff");
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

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
