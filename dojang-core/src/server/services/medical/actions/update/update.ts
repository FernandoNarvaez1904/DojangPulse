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

export const medicalUpdateInput = z.strictObject({
  studentId: student,
  allergies: name.nullable(),
  conditions: name.nullable(),
  instructions: name.nullable(),
});
export async function medicalUpdate(
  c: Context,
  i: z.output<typeof medicalUpdateInput>,
) {
  allow(c);
  return write(c, "medical.update", i.studentId, [
    stmt(
      c,
      "INSERT INTO @medical VALUES(?,?,?,?) ON CONFLICT(person_id) DO UPDATE SET allergies=excluded.allergies,conditions=excluded.conditions,instructions=excluded.instructions",
      await person(c, i.studentId),
      i.allergies,
      i.conditions,
      i.instructions,
    ),
  ]);
}
