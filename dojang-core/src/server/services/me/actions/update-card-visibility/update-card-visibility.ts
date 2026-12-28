import { type Context, z, student, write, guard, stmt } from "../../../core";
import { familyMedical } from "../../family-medical";
import { encodeVisibility } from "../../../card-visibility";
import { visibility } from "../../../../../lib/card-visibility";
export const meUpdateCardVisibilityInput = z.strictObject({
  studentId: student,
  previous: visibility,
  fields: visibility,
});
export async function meUpdateCardVisibility(
  c: Context,
  i: z.output<typeof meUpdateCardVisibilityInput>,
) {
  const scope = await familyMedical(c, i.studentId);
  return write(c, "me.updateCardVisibility", i.studentId, [
    stmt(
      c,
      "UPDATE @medical SET card_visibility=? WHERE " +
        scope.where +
        " AND card_visibility=?",
      encodeVisibility(i.fields),
      ...scope.args,
      encodeVisibility(i.previous),
    ),
    guard(c),
  ]);
}
