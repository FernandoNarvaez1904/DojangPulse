import { type Context, allow, z, rows } from "../../../core";
import { directory, order, range, dates } from "../../../browse";
export const schedulesListInput = z.strictObject({ ...directory, ...range });
export async function schedulesList(
  c: Context,
  i: z.output<typeof schedulesListInput>,
) {
  allow(c, "staff");
  const direction = order(i.sort);
  const sortBy = i.sortBy === "name" ? "g.name COLLATE NOCASE" : "p.id";
  return rows(
    c,
    `SELECT p.* FROM @schedule p JOIN @groups g ON g.id=p.group_id JOIN @persons a ON a.id=p.coach_id WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(g.name||' '||a.firstName||' '||a.lastName),lower(?))>0 AND coalesce(p.ends_on,'9999-12-31')>=? AND p.starts_on<=? ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    ...dates(i),
    i.limit + 1,
    c.position ?? 0,
  );
}
