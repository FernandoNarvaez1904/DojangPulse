import { type Context, allow, z, rows } from "../../../core";
import { directory, order, range, dates } from "../../../browse";
export const tournamentsListInput = z.strictObject({ ...directory, ...range });
export async function tournamentsList(
  c: Context,
  i: z.output<typeof tournamentsListInput>,
) {
  allow(c, "staff");
  const direction = order(i.sort);
  const sortBy = i.sortBy === "name" ? "p.name COLLATE NOCASE" : "p.id";
  return rows(
    c,
    `SELECT p.* FROM @tournament p WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(p.name),lower(?))>0 AND p.date BETWEEN ? AND ? ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    ...dates(i),
    i.limit + 1,
    c.position ?? 0,
  );
}
