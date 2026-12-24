import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, page, rows } from "../../../core";

export const competitionsGetResultsInput = z.strictObject({
  id: publicId,
  ...page,
});
export async function competitionsGetResults(
  c: Context,
  input: z.output<typeof competitionsGetResultsInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "tournament", input.id) };

  return rows(
    c,
    "SELECT c.*,r.student_id FROM @competitionResult c JOIN @registration r ON r.person_id=c.person_id WHERE tournament_id=? AND c.id>? ORDER BY c.id LIMIT ?",
    i.id,
    c.position ?? 0,
    i.limit + 1,
  );
}
