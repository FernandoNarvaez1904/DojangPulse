import { rankCode } from "../../../../../ranks";
import { resolveId } from "../../../identity";
import {
  type Context,
  z,
  student,
  person,
  linked,
  isAdmin,
} from "../../../core";
import { assigned, eligibility } from "../../../academic";
export const progressGetEligibilityInput = z.strictObject({
  studentId: student,
  to: rankCode,
});
export async function progressGetEligibility(
  c: Context,
  input: z.output<typeof progressGetEligibilityInput>,
) {
  const i = { ...input, to: await resolveId(c, "ranks", input.to) };
  const p = await person(c, i.studentId);
  if (c.roles.includes("coach") && !isAdmin(c)) await assigned(c, p);
  else await linked(c, i.studentId);
  return eligibility(c, p, i.to);
}
