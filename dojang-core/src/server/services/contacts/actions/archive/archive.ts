import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const contactsArchiveInput = z.strictObject({ id: publicId });
export async function contactsArchive(
  c: Context,
  input: z.output<typeof contactsArchiveInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "contacts", input.id) };

  return write(c, "contacts.archive", input.id, [
    stmt(
      c,
      "UPDATE @contacts SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
