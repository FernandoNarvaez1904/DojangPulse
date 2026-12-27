import { rankCode } from "../../../../../ranks";
import { resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const ranksGetInput = z.strictObject({ id: rankCode });
export async function ranksGet(
  c: Context,
  input: z.output<typeof ranksGetInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "ranks", input.id) };

  return one(
    c,
    "SELECT id,code AS public_id,name,revision,archived_at,prevRankId,nextRankId FROM @ranks WHERE id=?",
    i.id,
  );
}
