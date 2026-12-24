import { type Context, z, allow, student, person } from "../../../core";
import { guardians } from "../../../views";
export const guardiansListForStudentInput = z.strictObject({
  studentId: student,
});
export async function guardiansListForStudent(
  c: Context,
  i: z.output<typeof guardiansListForStudentInput>,
) {
  allow(c, "staff");
  return guardians(c, await person(c, i.studentId));
}
