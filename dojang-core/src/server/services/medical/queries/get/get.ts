import { type Context, allow, z, student, one, person } from "../../../core";

export const medicalGetInput = z.strictObject({ studentId: student });
export async function medicalGet(
  c: Context,
  i: z.output<typeof medicalGetInput>,
) {
  allow(c);
  const p = await person(c, i.studentId);
  console.info({
    action: "medical.read",
    actor: c.userId,
    requestId: c.requestId,
  });
  return one(
    c,
    "SELECT blood_type,allergies,conditions,instructions,emergency_name,emergency_relationship,emergency_phone FROM @medical WHERE person_id=?",
    p,
  );
}
