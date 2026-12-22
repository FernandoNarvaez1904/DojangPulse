import {
  type Context,
  allow,
  z,
  id,
  name,
  ulid,
  stmt,
  write,
} from "../../../core";

export const contactsCreateInput = z.strictObject({
  name,
  phone: name,
  email: z.email().optional(),
  address: name.optional(),
});
export async function contactsCreate(
  c: Context,
  i: z.output<typeof contactsCreateInput>,
) {
  allow(c, "staff");
  const key = ulid();
  return write(c, "contacts.create", key, [
    stmt(
      c,
      "INSERT INTO @contacts(public_id,name,phone,email,address) VALUES(?,?,?,?,?) RETURNING id,public_id",
      key,
      i.name,
      i.phone,
      i.email ?? null,
      i.address ?? null,
    ),
  ]);
}
