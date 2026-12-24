import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const tournamentsRestoreInput = z.strictObject({ id: publicId });
export async function tournamentsRestore(
  c: Context,
  input: z.output<typeof tournamentsRestoreInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "tournament", input.id) };

  return write(c, "tournaments.restore", input.id, [
    stmt(
      c,
      "UPDATE @tournament SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
