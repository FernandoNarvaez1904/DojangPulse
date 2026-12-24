import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const ranksRestoreInput = z.strictObject({ id: publicId });
export async function ranksRestore(
  c: Context,
  input: z.output<typeof ranksRestoreInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "ranks", input.id) };

  return write(c, "ranks.restore", input.id, [
    stmt(
      c,
      "UPDATE @ranks SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
