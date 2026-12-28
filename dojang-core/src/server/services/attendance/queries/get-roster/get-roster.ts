import { expectedStudents, rosterRows } from "../../../roster";
import { publicId } from "../../../identity";
import { type Context, allow, rows, z, lesson } from "../../../core";

export const attendanceGetRosterInput = z.strictObject({ classId: publicId });
export async function attendanceGetRoster(
  c: Context,
  i: z.output<typeof attendanceGetRosterInput>,
) {
  allow(c);
  const s = await lesson(c, i.classId);
  if (s.state === "scheduled")
    return rows(
      c,
      `SELECT r.student_id,p.firstName,p.lastName,NULL AS nextRankId,NULL AS alternateRankId,NULL AS status,NULL AS method,NULL AS revision
    FROM (${expectedStudents}) expected JOIN @persons p ON p.id=expected.person_id
    JOIN @registration r ON r.person_id=p.id ORDER BY p.lastName,p.firstName`,
      Number(s.id),
    );
  return rosterRows(c, Number(s.id));
}
