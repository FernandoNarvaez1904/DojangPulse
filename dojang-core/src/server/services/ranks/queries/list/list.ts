import { type Context, allow, z, id, name, page, rows } from "../../../core";

export const ranksListInput = z.strictObject({ ...page });
export async function ranksList(
  c: Context,
  i: z.output<typeof ranksListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT id,public_id,name,prevRankId,nextRankId FROM @ranks WHERE archived_at IS NULL AND id>? ORDER BY id LIMIT ?",
    i.after,
    i.limit,
  );
}
