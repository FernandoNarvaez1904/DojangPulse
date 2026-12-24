import { type Context, z, allow, rows, lesson } from "../../../core";

import { publicId } from "../../../identity";
export const classesGetAssignmentsInput = z.strictObject({ classId: publicId });
export async function classesGetAssignments(
  c: Context,
  i: z.output<typeof classesGetAssignmentsInput>,
) {
  allow(c, "staff", "coach");

  const s = await lesson(c, i.classId);
  const groups = await rows(
    c,
    "SELECT g.public_id,g.name FROM @groups g JOIN @classSessionGroup l ON g.id=l.group_id WHERE l.session_id=? ORDER BY g.name",
    Number(s.id),
  );
  const instructors = await rows(
    c,
    "SELECT student_id,firstName,lastName,p.id=? AS isPrimary FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE p.id=? OR p.id IN(SELECT coach_id FROM @classInstructor WHERE session_id=?) ORDER BY isPrimary DESC,p.id",
    Number(s.coach_id),
    Number(s.coach_id),
    Number(s.id),
  );
  return {
    classId: i.classId,
    groups,
    instructors: instructors.map((r) => ({
      ...r,
      primary: Boolean(r.isPrimary),
    })),
  };
}
