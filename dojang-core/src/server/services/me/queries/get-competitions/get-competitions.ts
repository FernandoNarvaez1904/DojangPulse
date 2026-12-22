import {
  type Context,
  z,
  id,
  name,
  student,
  page,
  rows,
  linked,
} from "../../../core";

export const meGetCompetitionsInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function meGetCompetitions(
  c: Context,
  i: z.output<typeof meGetCompetitionsInput>,
) {
  return rows(
    c,
    "SELECT a.id,name,date,category,place FROM @competitionResult a JOIN @tournament t ON t.id=a.tournament_id WHERE a.person_id=? AND a.id>? ORDER BY a.id LIMIT ?",
    await linked(c, i.studentId),
    i.after,
    i.limit,
  );
}
