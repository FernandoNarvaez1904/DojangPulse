import { bloodType } from "../../../../../lib/blood-type";
import {
  type Context,
  allow,
  z,
  name,
  student,
  stmt,
  write,
  person,
} from "../../../core";

export const medicalUpdateInput = z.union([
  z.strictObject({
    studentId: student,
    emergencyName: name.nullable(),
    emergencyRelationship: name.nullable(),
    emergencyPhone: name.nullable(),
  }),
  z.strictObject({
    studentId: student,
    bloodType: bloodType.nullish(),
    allergies: name.nullable(),
    conditions: name.nullable(),
    instructions: name.nullable(),
  }),
]);
export async function medicalUpdate(
  c: Context,
  i: z.output<typeof medicalUpdateInput>,
) {
  allow(c);
  if ("emergencyName" in i)
    return write(c, "medical.update", i.studentId, [
      stmt(
        c,
        "INSERT INTO @medical(person_id,emergency_name,emergency_relationship,emergency_phone) VALUES(?,?,?,?) ON CONFLICT(person_id) DO UPDATE SET emergency_name=excluded.emergency_name,emergency_relationship=excluded.emergency_relationship,emergency_phone=excluded.emergency_phone",
        await person(c, i.studentId),
        i.emergencyName,
        i.emergencyRelationship,
        i.emergencyPhone,
      ),
    ]);
  return write(c, "medical.update", i.studentId, [
    stmt(
      c,
      "INSERT INTO @medical(person_id,blood_type,allergies,conditions,instructions) VALUES(?,?,?,?,?) ON CONFLICT(person_id) DO UPDATE SET blood_type=CASE WHEN ? THEN excluded.blood_type ELSE blood_type END,allergies=excluded.allergies,conditions=excluded.conditions,instructions=excluded.instructions",
      await person(c, i.studentId),
      i.bloodType ?? null,
      i.allergies,
      i.conditions,
      i.instructions,
      Number(i.bloodType !== undefined),
    ),
  ]);
}
