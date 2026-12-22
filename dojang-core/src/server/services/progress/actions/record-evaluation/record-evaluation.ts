import { assigned, eligibility } from "../../../academic";
import {
  type Context,
  allow,
  z,
  student,
  amount,
  stmt,
  write,
  person,
} from "../../../core";

export const progressRecordEvaluationInput = z.strictObject({
  studentId: student,
  requirementId: amount,
  level: z.number().int().nonnegative(),
});
export async function progressRecordEvaluation(
  c: Context,
  i: z.output<typeof progressRecordEvaluationInput>,
) {
  allow(c, "coach");
  const p = await person(c, i.studentId);
  await assigned(c, p);
  return write(c, "progress.recordEvaluation", i.studentId, [
    stmt(
      c,
      "INSERT INTO @progress_history(person_id,requirement_id,level,actor,recorded_at) VALUES(?,?,?,?,?)",
      p,
      i.requirementId,
      i.level,
      c.userId,
      Date.now(),
    ),
    stmt(
      c,
      "INSERT INTO @rankRequirementPerson(person_id,requirement_id,level) VALUES(?,?,?) ON CONFLICT(person_id,requirement_id) DO UPDATE SET level=excluded.level RETURNING level",
      p,
      i.requirementId,
      i.level,
    ),
  ]);
}
