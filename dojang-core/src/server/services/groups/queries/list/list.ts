import { permitted, permissionsFor } from "../../../../api/policy";
import { scheduleDays } from "../../../calendar";
import { type Context, allow, z, rows } from "../../../core";
import { directory, order } from "../../../browse";
export const groupsListInput = z.strictObject({ ...directory });
export async function groupsList(
  c: Context,
  i: z.output<typeof groupsListInput>,
) {
  allow(c);
  const direction = order(i.sort);
  const sortBy = i.sortBy === "name" ? "p.name COLLATE NOCASE" : "p.id";
  const access = await permissionsFor(c);
  const result = await rows(
    c,
    `SELECT p.*,CASE WHEN ? THEN (SELECT count(*) FROM @personGroup m JOIN @persons a ON a.id=m.personId JOIN @registration r ON r.person_id=a.id WHERE m.groupId=p.id AND m.removed_at IS NULL AND a.archived_at IS NULL) END studentCount,
 CASE WHEN ? THEN (SELECT json_group_array(json_object('weekday',weekday,'weekday_mask',weekday_mask,'minute',start_minute,'duration',duration_minutes) ORDER BY start_minute,weekday) FROM @schedule WHERE group_id=p.id AND archived_at IS NULL AND (ends_on IS NULL OR ends_on>=date('now'))) END slots FROM @groups p WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(p.name),lower(?))>0 ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(permitted(c.roles, "groups.getRoster", access)),
    Number(permitted(c.roles, "schedules.list", access)),
    Number(i.archived),
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
  return result.map(({ slots, ...row }) => ({
    ...row,
    slots:
      slots == null
        ? null
        : z
            .array(
              z.object({
                weekday: z.number(),
                weekday_mask: z.number().nullable(),
                minute: z.number(),
                duration: z.number(),
              }),
            )
            .parse(JSON.parse(String(slots)))
            .map((s) => ({
              days: scheduleDays(s),
              minute: s.minute,
              duration: s.duration,
            })),
  }));
}
