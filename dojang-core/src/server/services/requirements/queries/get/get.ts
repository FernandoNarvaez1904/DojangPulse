import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const requirementsGetInput = z.strictObject({ id: publicId });
export async function requirementsGet(
  c: Context,
  input: z.output<typeof requirementsGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "rankRequirement", input.id) };

  return one(c, "SELECT * FROM @rankRequirement WHERE id=?", i.id);
}
