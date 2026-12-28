import { type Context, allow, z, rows } from "../../../core";
import { permitted, permissionsFor } from "../../../../api/policy";
import { directory, order } from "../../../browse";
export const studentsListInput = z.strictObject({ ...directory });
export async function studentsList(
  c: Context,
  i: z.output<typeof studentsListInput>,
) {
  allow(c);
  const direction = order(i.sort);
  const sortBy =
    i.sortBy === "name" ? "lastName||' '||firstName COLLATE NOCASE" : "p.id";
  const access = await permissionsFor(c);
  return rows(
    c,
    `SELECT p.id,student_id,firstName,lastName,currentRank,revision,p.archived_at,
    CASE WHEN ? AND p.archived_at IS NULL AND p.photo_key IS NOT NULL THEN '/files/photo/' || student_id END photoUrl,
    CASE WHEN ? THEN (SELECT name FROM @ranks WHERE id=p.currentRank) END rankName,
    CASE WHEN ? THEN (SELECT group_concat(g.name,', ') FROM @personGroup m JOIN @groups g ON m.groupId=g.id WHERE m.personId=p.id AND m.removed_at IS NULL AND g.archived_at IS NULL) END groupNames FROM @persons p JOIN @registration ON person_id=p.id WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(firstName||' '||lastName||' '||student_id),lower(?))>0 ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(permitted(c.roles, "students.get", access)),
    Number(permitted(c.roles, "ranks.get", access)),
    Number(permitted(c.roles, "groups.list", access)),
    Number(i.archived),
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
