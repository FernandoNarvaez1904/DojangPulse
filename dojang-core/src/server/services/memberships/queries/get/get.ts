import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const membershipsGetInput = z.strictObject({ id: publicId });
export async function membershipsGet(
  c: Context,
  input: z.output<typeof membershipsGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "membership", input.id) };

  return one(c, "SELECT * FROM @membership WHERE id=?", i.id);
}
