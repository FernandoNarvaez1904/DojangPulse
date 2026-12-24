import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const groupsRestoreInput = z.strictObject({ id: publicId });
export async function groupsRestore(
  c: Context,
  input: z.output<typeof groupsRestoreInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "groups", input.id) };

  return write(c, "groups.restore", input.id, [
    stmt(
      c,
      "UPDATE @groups SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
