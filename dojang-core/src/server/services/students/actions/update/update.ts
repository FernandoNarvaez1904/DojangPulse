import { measurement } from "../../../student-input";
import {
  type Context,
  allow,
  z,
  name,
  student,
  amount,
  stmt,
  guard,
  write,
  fail,
  person,
} from "../../../core";

export const studentsUpdateInput = z.strictObject({
  firstName: name,
  lastName: name,
  birthDate: z.iso.date(),
  height: measurement.optional(),
  weight: measurement.optional(),
  phone: name.optional(),
  email: z.email().optional(),
  address: name.optional(),
  studentId: student,
  revision: amount,
});
export async function studentsUpdate(
  c: Context,
  i: z.output<typeof studentsUpdateInput>,
) {
  allow(c);
  if (i.birthDate > new Date().toISOString().slice(0, 10)) fail("BAD_REQUEST");
  return write(c, "students.update", i.studentId, [
    stmt(
      c,
      "UPDATE @persons SET firstName=?,lastName=?,birthDate=?,height=?,weight=?,phone=?,email=?,address=?,revision=revision+1 WHERE id=? AND revision=?",
      i.firstName,
      i.lastName,
      i.birthDate,
      i.height ?? null,
      i.weight ?? null,
      i.phone ?? null,
      i.email ?? null,
      i.address ?? null,
      await person(c, i.studentId),
      i.revision,
    ),
    guard(c),
    stmt(c, "SELECT ? AS revision", i.revision + 1),
  ]);
}
