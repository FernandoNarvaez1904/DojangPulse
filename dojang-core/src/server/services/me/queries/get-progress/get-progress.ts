import { type Context, z, student, page, rows, linked } from "../../../core";

export const meGetProgressInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function meGetProgress(
  c: Context,
  i: z.output<typeof meGetProgressInput>,
) {
  return rows(
    c,
    "SELECT a.id,r.public_id as requirementId,name,level,levelNeeded,unit FROM @rankRequirementPerson a JOIN @rankRequirement r ON r.id=a.requirement_id WHERE a.person_id=? AND a.id>? ORDER BY a.id LIMIT ?",
    await linked(c, i.studentId),
    c.position ?? 0,
    i.limit + 1,
  );
}
