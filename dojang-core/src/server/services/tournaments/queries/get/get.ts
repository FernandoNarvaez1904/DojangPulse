import { type Context, allow, z, id, amount, one } from "../../../core";

export const tournamentsGetInput = z.strictObject({ id: amount });
export async function tournamentsGet(
  c: Context,
  i: z.output<typeof tournamentsGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @tournament WHERE id=?", i.id);
}
