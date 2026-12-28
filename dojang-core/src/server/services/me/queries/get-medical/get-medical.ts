import { type Context, z, student, one } from "../../../core";
import { ownMedical } from "../../own-medical";
export const meGetMedicalInput = z.strictObject({ studentId: student });
export async function meGetMedical(
  c: Context,
  i: z.output<typeof meGetMedicalInput>,
) {
  const scope = await ownMedical(c, i.studentId);
  console.info({
    action: "medical.read",
    actor: c.userId,
    requestId: c.requestId,
  });
  return one(
    c,
    "SELECT blood_type,allergies,conditions,instructions,emergency_name,emergency_relationship,emergency_phone FROM @medical WHERE " +
      scope.where,
    ...scope.args,
  );
}
