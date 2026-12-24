import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  student,
  ulid,
  amount,
  stmt,
  write,
  person,
} from "../../../core";

export const competitionsRecordResultInput = z.strictObject({
  studentId: student,
  tournamentId: publicId,
  category: name,
  place: amount.nullable(),
  observations: name.optional(),
});
export async function competitionsRecordResult(
  c: Context,
  input: z.output<typeof competitionsRecordResultInput>,
) {
  allow(c, "staff");
  const i = {
    ...input,
    tournamentId: await resolveId(c, "tournament", input.tournamentId),
  };

  return write(c, "competitions.recordResult", i.studentId, [
    stmt(
      c,
      "INSERT INTO @competitionResult(public_id,person_id,tournament_id,category,place,observations) VALUES(?,?,?,?,?,?) ON CONFLICT(tournament_id,person_id,category) DO UPDATE SET place=excluded.place,observations=excluded.observations RETURNING public_id",
      ulid(),
      await person(c, i.studentId),
      i.tournamentId,
      i.category,
      i.place,
      i.observations ?? null,
    ),
  ]);
}
