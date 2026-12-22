import { type Context, allow, z, id, amount, one } from "../../../core";

export const contactsGetInput = z.strictObject({ id: amount });
export async function contactsGet(
  c: Context,
  i: z.output<typeof contactsGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @contacts WHERE id=?", i.id);
}
