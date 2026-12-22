import { type Context, allow, z, id, amount, one } from "../../../core";

export const ranksGetInput = z.strictObject({ id: amount });
export async function ranksGet(c: Context, i: z.output<typeof ranksGetInput>) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @ranks WHERE id=?", i.id);
}
