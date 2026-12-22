import {
  type Context,
  allow,
  z,
  id,
  student,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const instructorsDeactivateInput = z.strictObject({
  studentId: student,
});
export async function instructorsDeactivate(
  c: Context,
  i: z.output<typeof instructorsDeactivateInput>,
) {
  allow(c);
  const p = await person(c, i.studentId);
  return write(c, "instructors.deactivate", i.studentId, [
    guard(
      c,
      "NOT EXISTS(SELECT 1 FROM @classSession s WHERE state IN ('scheduled','active') AND (s.coach_id=? OR EXISTS(SELECT 1 FROM @classInstructor a WHERE a.session_id=s.id AND a.coach_id=?))) AND NOT EXISTS(SELECT 1 FROM @schedule WHERE coach_id=? AND archived_at IS NULL)",
      p,
      p,
      p,
    ),
    stmt(c, "UPDATE @persons SET isCoach=0 WHERE id=? AND isCoach=1", p),
    guard(c),
  ]);
}
