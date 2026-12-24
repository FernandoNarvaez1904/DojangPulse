import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const contactsGetInput = z.strictObject({ id: publicId });
export async function contactsGet(
  c: Context,
  input: z.output<typeof contactsGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "contacts", input.id) };

  return one(c, "SELECT * FROM @contacts WHERE id=?", i.id);
}
