import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const ranksArchiveInput = z.strictObject({ id: publicId });
export async function ranksArchive(
  c: Context,
  input: z.output<typeof ranksArchiveInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "ranks", input.id) };

  return write(c, "ranks.archive", input.id, [
    stmt(
      c,
      "UPDATE @ranks SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
