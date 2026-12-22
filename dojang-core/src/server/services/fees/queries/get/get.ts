import { type Context, allow, z, id, amount, one } from "../../../core";

export const feesGetInput = z.strictObject({ id: amount });
export async function feesGet(c: Context, i: z.output<typeof feesGetInput>) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @balance WHERE id=?", i.id);
}
