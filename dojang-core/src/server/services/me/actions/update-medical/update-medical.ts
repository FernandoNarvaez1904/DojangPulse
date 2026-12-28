import { bloodType } from "../../../../../lib/blood-type";
import {
  type Context,
  z,
  student,
  name,
  write,
  stmt,
  guard,
} from "../../../core";
import { familyMedical } from "../../family-medical";
const fields = z.strictObject({
  bloodType: bloodType.nullable(),
  allergies: name.nullable(),
  conditions: name.nullable(),
  instructions: name.nullable(),
  emergencyName: name.nullable(),
  emergencyRelationship: name.nullable(),
  emergencyPhone: name.nullable(),
});
export const meUpdateMedicalInput = fields.extend({
  studentId: student,
  previous: fields,
});
function values(v: z.output<typeof fields>) {
  return [
    v.bloodType,
    v.allergies,
    v.conditions,
    v.instructions,
    v.emergencyName,
    v.emergencyRelationship,
    v.emergencyPhone,
  ];
}
export async function meUpdateMedical(
  c: Context,
  i: z.output<typeof meUpdateMedicalInput>,
) {
  const scope = await familyMedical(c, i.studentId);
  return write(c, "me.updateMedical", i.studentId, [
    stmt(
      c,
      `UPDATE @medical SET blood_type=?,allergies=?,conditions=?,instructions=?,emergency_name=?,emergency_relationship=?,emergency_phone=? WHERE ${scope.where} AND blood_type IS ? AND allergies IS ? AND conditions IS ? AND instructions IS ? AND emergency_name IS ? AND emergency_relationship IS ? AND emergency_phone IS ?`,
      ...values(i),
      ...scope.args,
      ...values(i.previous),
    ),
    guard(c),
  ]);
}
