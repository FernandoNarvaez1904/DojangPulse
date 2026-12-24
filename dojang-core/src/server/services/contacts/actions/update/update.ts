import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const contactsUpdateInput = z.strictObject({
  revision: z.number().int().positive(),
  id: publicId,
  name,
  phone: name,
  email: z.email().nullable(),
  address: name.nullable(),
});
export async function contactsUpdate(
  c: Context,
  input: z.output<typeof contactsUpdateInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "contacts", input.id) };

  return write(c, "contacts.update", input.id, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @contacts WHERE public_id=? AND revision=?)",
      input.id,
      i.revision,
    ),
    stmt(
      c,
      "UPDATE @contacts SET revision=revision+1,name=?,phone=?,email=?,address=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.phone,
      i.email,
      i.address,
      i.id,
    ),
    guard(c),
  ]);
}
