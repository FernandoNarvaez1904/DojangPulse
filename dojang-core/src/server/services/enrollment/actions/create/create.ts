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

export const enrollmentCreateInput = z.strictObject({
  studentId: student,
  groupId: publicId,
});
export async function enrollmentCreate(
  c: Context,
  input: z.output<typeof enrollmentCreateInput>,
) {
  allow(c, "staff");
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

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
