import { type Context, z, student, one } from "../../../core";
import { familyMedical } from "../../family-medical";
import { visibleFields } from "../../../card-visibility";
export const meGetCardVisibilityInput = z.strictObject({ studentId: student });
export async function meGetCardVisibility(
  c: Context,
  i: z.output<typeof meGetCardVisibilityInput>,
) {
  const scope = await familyMedical(c, i.studentId);
  const row = await one(
    c,
    "SELECT card_visibility FROM @medical WHERE " + scope.where,
    ...scope.args,
  );
  return { fields: visibleFields(Number(row.card_visibility)) };
}
