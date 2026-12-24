import { type Context, z, student, page, rows, linked } from "../../../core";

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
    "SELECT a.id,a.public_id,t.public_id as tournamentId,name,date,category,place FROM @competitionResult a JOIN @tournament t ON t.id=a.tournament_id WHERE a.person_id=? AND a.id>? ORDER BY a.id LIMIT ?",
    await linked(c, i.studentId),
    c.position ?? 0,
    i.limit + 1,
  );
}
