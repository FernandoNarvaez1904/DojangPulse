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

export const contactsArchiveInput = z.strictObject({ id: amount });
export async function contactsArchive(
  c: Context,
  i: z.output<typeof contactsArchiveInput>,
) {
  allow(c, "staff");
  return write(c, "contacts.archive", String(i.id), [
    stmt(
      c,
      "UPDATE @contacts SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
