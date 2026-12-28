import { permissionsFor, permitted } from "../../../../api/policy";
import { scheduleDays } from "../../../calendar";
import { type Context, allow, z, rows } from "../../../core";
import { directory, order, range, dates } from "../../../browse";
export const schedulesListInput = z.strictObject({ ...directory, ...range });
export async function schedulesList(
  c: Context,
  i: z.output<typeof schedulesListInput>,
) {
  allow(c);
  const direction = order(i.sort);
  const sortBy =
    i.sortBy === "name" ? "coalesce(p.name,g.name) COLLATE NOCASE" : "p.id";
  const schedules = await rows(
    c,
    `SELECT p.*,CASE WHEN ? THEN g.name END groupName FROM @schedule p JOIN @groups g ON g.id=p.group_id WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(g.name || ' ' || coalesce(p.name,'')),lower(?))>0 AND coalesce(p.ends_on,'9999-12-31')>=? AND p.starts_on<=? ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(permitted(c.roles, "groups.list", await permissionsFor(c))),
    Number(i.archived),
    i.search ?? "",
    ...dates(i),
    i.limit + 1,
    c.position ?? 0,
  );
  return schedules.map((row) => ({ ...row, weekdays: scheduleDays(row) }));
}
