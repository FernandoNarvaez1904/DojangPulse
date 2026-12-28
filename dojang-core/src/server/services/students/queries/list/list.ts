import { type Context, allow, fail, z, rows } from "../../../core";
import { permitted, permissionsFor } from "../../../../api/policy";
import { directory, order } from "../../../browse";
import { rankCode } from "../../../../../ranks";
import { publicId } from "../../../identity";
export const studentsListInput = z.strictObject({
  ...directory,
  sortBy: z.enum(["created", "name", "rank"]).default("created"),
  excludeGroupId: publicId.optional(),
  rankId: rankCode.optional(),
  groupId: publicId.nullable().optional(),
});
export async function studentsList(
  c: Context,
  i: z.output<typeof studentsListInput>,
) {
  allow(c);
  const direction = order(i.sort);
  const access = await permissionsFor(c);
  if (i.sortBy === "rank" && !permitted(c.roles, "ranks.get", access))
    fail("FORBIDDEN");
  const fold = (expr: string) =>
    [..."áéíóúüÁÉÍÓÚÜÑ"].reduce(
      (sql, char, index) =>
        "replace(" + sql + ",'" + char + "','" + "aeiouuaeiouuñ"[index] + "')",
      "lower(" + expr + ")",
    );
  const nameOrder =
    fold("trim(firstName)") + " " + direction + "," + fold("trim(lastName)");
  const sortBy =
    i.sortBy === "rank"
      ? "(SELECT CASE code " +
        rankCode.options
          .map((code, index) => "WHEN '" + code + "' THEN " + index)
          .join(" ") +
        " END FROM @ranks WHERE id=p.currentRank) " +
        direction +
        "," +
        nameOrder
      : i.sortBy === "name"
        ? nameOrder
        : "p.id";
  const conditions: string[] = [];
  const values: string[] = [];
  if (i.excludeGroupId) {
    if (!permitted(c.roles, "groups.getRoster", access)) fail("FORBIDDEN");
    conditions.push(
      "NOT EXISTS(SELECT 1 FROM @personGroup m JOIN @groups g ON g.id=m.groupId WHERE m.personId=p.id AND m.removed_at IS NULL AND g.public_id=?)",
    );
    values.push(i.excludeGroupId);
  }
  if (i.search) {
    conditions.push(
      "instr(" +
        fold("firstName||' '||lastName||' '||student_id") +
        "," +
        fold("?") +
        ")>0",
    );
    values.push(i.search);
  }
  if (i.rankId) {
    if (!permitted(c.roles, "ranks.get", access)) fail("FORBIDDEN");
    conditions.push("p.currentRank=(SELECT id FROM @ranks WHERE code=?)");
    values.push(i.rankId);
  }
  if (i.groupId !== undefined) {
    if (!permitted(c.roles, "groups.list", access)) fail("FORBIDDEN");
    const membership =
      "SELECT 1 FROM @personGroup m JOIN @groups g ON m.groupId=g.id WHERE m.personId=p.id AND m.removed_at IS NULL AND g.archived_at IS NULL";
    if (i.groupId === null) conditions.push("NOT EXISTS(" + membership + ")");
    else {
      conditions.push("EXISTS(" + membership + " AND g.public_id=?)");
      values.push(i.groupId);
    }
  }
  return rows(
    c,
    `SELECT p.id,student_id,firstName,lastName,currentRank,revision,p.archived_at,
    CASE WHEN ? AND p.archived_at IS NULL AND p.photo_key IS NOT NULL THEN '/files/photo/' || student_id END photoUrl,
    CASE WHEN ? THEN (SELECT name FROM @ranks WHERE id=p.currentRank) END rankName,
    CASE WHEN ? THEN (SELECT group_concat(g.name,', ') FROM @personGroup m JOIN @groups g ON m.groupId=g.id WHERE m.personId=p.id AND m.removed_at IS NULL AND g.archived_at IS NULL) END groupNames FROM @persons p JOIN @registration ON person_id=p.id WHERE (p.archived_at IS NOT NULL)=? ${conditions.map((condition) => " AND " + condition).join("")} ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(permitted(c.roles, "students.get", access)),
    Number(permitted(c.roles, "ranks.get", access)),
    Number(permitted(c.roles, "groups.list", access)),
    Number(i.archived),

    ...values,
    i.limit + 1,
    c.position ?? 0,
  );
}
