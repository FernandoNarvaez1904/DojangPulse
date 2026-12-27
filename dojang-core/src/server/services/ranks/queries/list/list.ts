import { type Context, allow, z, rows } from "../../../core";
import { directory, order } from "../../../browse";
export const ranksListInput = z.strictObject({ ...directory });
export async function ranksList(
  c: Context,
  i: z.output<typeof ranksListInput>,
) {
  allow(c);
  const direction = order(i.sort);
  const sortBy =
    i.sortBy === "name"
      ? "p.name COLLATE NOCASE"
      : "CASE substr(p.code,1,3) WHEN 'GUP' THEN 10-cast(substr(p.code,5) AS integer) WHEN 'POO' THEN 10+cast(substr(p.code,6) AS integer) ELSE 14+cast(substr(p.code,5) AS integer) END";
  return rows(
    c,
    `SELECT p.id,p.code AS public_id,p.name,p.revision,p.archived_at,p.prevRankId,p.nextRankId FROM @ranks p WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(p.name),lower(?))>0 ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
