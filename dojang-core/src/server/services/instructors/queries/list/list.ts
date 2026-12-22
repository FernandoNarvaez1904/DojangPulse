import { type Context, allow, z, id, name, page, rows } from "../../../core";

export const instructorsListInput = z.strictObject({
  ...page,
  search: name.optional(),
});
export async function instructorsList(
  c: Context,
  i: z.output<typeof instructorsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT p.id,student_id,firstName,lastName,currentRank,revision FROM @persons p JOIN @registration ON person_id=p.id WHERE p.archived_at IS NULL AND isCoach=1 AND p.id>? AND instr(lower(firstName||' '||lastName||' '||student_id),lower(?))>0 ORDER BY p.id LIMIT ?",
    i.after,
    i.search ?? "",
    i.limit,
  );
}
