import {
  type Context,
  allow,
  z,
  id,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const contactsRestoreInput = z.strictObject({ id: amount });
export async function contactsRestore(
  c: Context,
  i: z.output<typeof contactsRestoreInput>,
) {
  allow(c, "staff");
  return write(c, "contacts.restore", String(i.id), [
    stmt(
      c,
      "UPDATE @contacts SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
