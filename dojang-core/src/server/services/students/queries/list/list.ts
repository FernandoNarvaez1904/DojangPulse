import { type Context, allow, z, rows } from "../../../core";
import { directory, order } from "../../../browse";
export const studentsListInput = z.strictObject({ ...directory });
export async function studentsList(
  c: Context,
  i: z.output<typeof studentsListInput>,
) {
  allow(c, "staff");
  const direction = order(i.sort);
  const sortBy =
    i.sortBy === "name" ? "lastName||' '||firstName COLLATE NOCASE" : "p.id";
  return rows(
    c,
    `SELECT p.id,student_id,firstName,lastName,currentRank,revision,p.archived_at FROM @persons p JOIN @registration ON person_id=p.id WHERE (p.archived_at IS NOT NULL)=? AND instr(lower(firstName||' '||lastName||' '||student_id),lower(?))>0 AND isCoach=0 ORDER BY ${sortBy} ${direction},p.id ${direction} LIMIT ? OFFSET ?`,
    Number(i.archived),
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
