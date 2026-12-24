import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const contactsRestoreInput = z.strictObject({ id: publicId });
export async function contactsRestore(
  c: Context,
  input: z.output<typeof contactsRestoreInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "contacts", input.id) };

  return write(c, "contacts.restore", input.id, [
    stmt(
      c,
      "UPDATE @contacts SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
