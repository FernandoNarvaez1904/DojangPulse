import { type Context, allow, z, id, amount, one } from "../../../core";

export const schedulesGetInput = z.strictObject({ id: amount });
export async function schedulesGet(
  c: Context,
  i: z.output<typeof schedulesGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @schedule WHERE id=?", i.id);
}
