import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const groupsArchiveInput = z.strictObject({ id: publicId });
export async function groupsArchive(
  c: Context,
  input: z.output<typeof groupsArchiveInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "groups", input.id) };

  return write(c, "groups.archive", input.id, [
    stmt(
      c,
      "UPDATE @groups SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
