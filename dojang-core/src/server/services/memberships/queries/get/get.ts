import { type Context, allow, z, id, amount, one } from "../../../core";

export const membershipsGetInput = z.strictObject({ id: amount });
export async function membershipsGet(
  c: Context,
  i: z.output<typeof membershipsGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @membership WHERE id=?", i.id);
}
