import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const membershipsPauseInput = z.strictObject({ id: publicId });
export async function membershipsPause(
  c: Context,
  input: z.output<typeof membershipsPauseInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "membership", input.id) };

  return write(c, "memberships.pause", input.id, [
    stmt(
      c,
      "UPDATE @membership SET revision=revision+1,paused=1 WHERE id=?",
      i.id,
    ),
    guard(c),
  ]);
}
