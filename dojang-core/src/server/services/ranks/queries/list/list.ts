import { type Context, allow, z, rows } from "../../../core";
import { directory, order } from "../../../browse";
export const ranksListInput = z.strictObject({ ...directory });
export async function ranksList(
  c: Context,
  i: z.output<typeof ranksListInput>,
) {
  allow(c, "staff");
  const direction = order(i.sort);
  const sortBy = i.sortBy === "name" ? "p.name COLLATE NOCASE" : "p.id";
  return rows(
    c,
    `SELECT p.* FROM @ranks p WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(p.name),lower(?))>0 ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
