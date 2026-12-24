import { publicId, resolveMany } from "../../../identity";
import {
  type Context,
  allow,
  z,
  stmt,
  guard,
  write,
  fail,
} from "../../../core";

export const ranksReorderInput = z.strictObject({
  order: z.array(publicId).min(1).max(80),
});
export async function ranksReorder(
  c: Context,
  input: z.output<typeof ranksReorderInput>,
) {
  allow(c);
  const i = { ...input, order: await resolveMany(c, "ranks", input.order) };

  const ids = i.order;
  if (new Set(ids).size !== ids.length) fail("BAD_REQUEST");
  return write(c, "ranks.reorder", "curriculum", [
    guard(
      c,
      "(SELECT count(*) FROM @ranks WHERE archived_at IS NULL)=? AND (SELECT count(*) FROM @ranks WHERE archived_at IS NULL AND id IN(SELECT value FROM json_each(?)))=?",
      ids.length,
      JSON.stringify(ids),
      ids.length,
    ),
    ...ids.map((rank, k) =>
      stmt(
        c,
        "UPDATE @ranks SET revision=revision+1,prevRankId=?,nextRankId=? WHERE id=?",
        ids[k - 1] ?? null,
        ids[k + 1] ?? null,
        rank,
      ),
    ),
  ]);
}
