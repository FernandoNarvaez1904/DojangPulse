import {
  type Context,
  allow,
  z,
  id,
  student,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const instructorsActivateInput = z.strictObject({ studentId: student });
export async function instructorsActivate(
  c: Context,
  i: z.output<typeof instructorsActivateInput>,
) {
  allow(c);
  return write(c, "instructors.activate", i.studentId, [
    stmt(
      c,
      "UPDATE @persons SET isCoach=1 WHERE id=?",
      await person(c, i.studentId),
    ),
    guard(c),
  ]);
}
