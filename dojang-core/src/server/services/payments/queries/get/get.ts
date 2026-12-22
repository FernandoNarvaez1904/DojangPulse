import { type Context, allow, z, id, amount, one } from "../../../core";

export const paymentsGetInput = z.strictObject({ id: amount });
export async function paymentsGet(
  c: Context,
  i: z.output<typeof paymentsGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @payment WHERE id=?", i.id);
}
