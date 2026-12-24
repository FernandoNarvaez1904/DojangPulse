import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const paymentsGetInput = z.strictObject({ id: publicId });
export async function paymentsGet(
  c: Context,
  input: z.output<typeof paymentsGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "payment", input.id) };

  return one(c, "SELECT * FROM @payment WHERE id=?", i.id);
}
