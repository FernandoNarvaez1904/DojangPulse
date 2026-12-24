import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const tournamentsArchiveInput = z.strictObject({ id: publicId });
export async function tournamentsArchive(
  c: Context,
  input: z.output<typeof tournamentsArchiveInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "tournament", input.id) };

  return write(c, "tournaments.archive", input.id, [
    stmt(
      c,
      "UPDATE @tournament SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
