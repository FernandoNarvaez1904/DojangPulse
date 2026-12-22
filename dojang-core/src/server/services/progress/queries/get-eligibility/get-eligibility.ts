import {
  type Context,
  z,
  student,
  amount,
  person,
  linked,
  office,
} from "../../../core";
import { assigned, eligibility } from "../../../academic";
export const progressGetEligibilityInput = z.strictObject({
  studentId: student,
  to: amount,
});
export async function progressGetEligibility(
  c: Context,
  i: z.output<typeof progressGetEligibilityInput>,
) {
  const p = await person(c, i.studentId);
  if (c.roles.includes("coach") && !office(c)) await assigned(c, p);
  else await linked(c, i.studentId);
  return eligibility(c, p, i.to);
}
