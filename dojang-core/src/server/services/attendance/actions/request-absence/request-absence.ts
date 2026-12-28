import {
  type Context,
  z,
  student,
  name,
  stmt,
  guard,
  write,
  linked,
} from "../../../core";
import { publicId } from "../../../identity";
export const attendanceRequestAbsenceInput = z.strictObject({
  studentId: student,
  classId: publicId,
  reason: name,
});
export async function attendanceRequestAbsence(
  c: Context,
  i: z.output<typeof attendanceRequestAbsenceInput>,
) {
  const personId = await linked(c, i.studentId);
  return write(c, "attendance.requestAbsence", i.classId, [
    stmt(
      c,
      `INSERT INTO @absence_request(session_id,person_id,reason,requested_by,requested_at)
 SELECT DISTINCT s.id,p.id,?,?,? FROM @classSession s
 JOIN @classSessionGroup cg ON cg.session_id=s.id
 JOIN @personGroup pg ON pg.groupId=cg.group_id AND pg.removed_at IS NULL
 JOIN @persons p ON p.id=pg.personId AND p.archived_at IS NULL
 WHERE s.public_id=? AND s.archived_at IS NULL AND s.state='scheduled' AND s.start_time>?
 AND p.id=? AND ((? AND p.user_id=?) OR (? AND EXISTS(
 SELECT 1 FROM @guardian_access ga JOIN @contacts t ON t.id=ga.contact_id
 JOIN @personContact pc ON pc.contact_id=t.id AND pc.person_id=ga.person_id
 WHERE ga.person_id=p.id AND ga.user_id=? AND pc.guardian=1 AND t.archived_at IS NULL)))
 ON CONFLICT(session_id,person_id) DO NOTHING`,
      i.reason,
      c.userId,
      Date.now(),
      i.classId,
      Date.now(),
      personId,
      Number(c.roles.includes("student")),
      c.userId,
      Number(c.roles.includes("guardian")),
      c.userId,
    ),
    guard(c),
  ]);
}
