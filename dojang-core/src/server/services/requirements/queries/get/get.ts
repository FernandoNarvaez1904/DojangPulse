import { type Context, allow, z, id, amount, one } from "../../../core";

export const requirementsGetInput = z.strictObject({ id: amount });
export async function requirementsGet(
  c: Context,
  i: z.output<typeof requirementsGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @rankRequirement WHERE id=?", i.id);
}
