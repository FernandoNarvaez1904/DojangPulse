import {
  type Context,
  allow,
  z,
  id,
  name,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const contactsUpdateInput = z.strictObject({
  id: amount,
  name,
  phone: name,
  email: z.email().nullable(),
  address: name.nullable(),
});
export async function contactsUpdate(
  c: Context,
  i: z.output<typeof contactsUpdateInput>,
) {
  allow(c, "staff");
  return write(c, "contacts.update", String(i.id), [
    stmt(
      c,
      "UPDATE @contacts SET name=?,phone=?,email=?,address=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.phone,
      i.email,
      i.address,
      i.id,
    ),
    guard(c),
  ]);
}
