import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  guard,
  z,
  student,
  stmt,
  write,
  person,
} from "../../../core";

export const progressRecordEvaluationInput = z.strictObject({
  studentId: student,
  requirementId: publicId,
  level: z.number().int().nonnegative(),
});
export async function progressRecordEvaluation(
  c: Context,
  input: z.output<typeof progressRecordEvaluationInput>,
) {
  allow(c);
  const i = {
    ...input,
    requirementId: await resolveId(c, "rankRequirement", input.requirementId),
  };

  const p = await person(c, i.studentId);
  return write(c, "progress.recordEvaluation", i.studentId, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @rankRequirement WHERE id=? AND archived_at IS NULL AND (unit<>'level' OR ?<=max(10,levelNeeded)))",
      i.requirementId,
      i.level,
    ),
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
