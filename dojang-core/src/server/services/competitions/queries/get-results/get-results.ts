import { type Context, allow, z, id, amount, page, rows } from "../../../core";

export const competitionsGetResultsInput = z.strictObject({
  id: amount,
  ...page,
});
export async function competitionsGetResults(
  c: Context,
  i: z.output<typeof competitionsGetResultsInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT c.*,r.student_id FROM @competitionResult c JOIN @registration r ON r.person_id=c.person_id WHERE tournament_id=? AND c.id>? ORDER BY c.id LIMIT ?",
    i.id,
    i.after,
    i.limit,
  );
}
