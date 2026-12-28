import {
  type Context,
  z,
  allow,
  student,
  stmt,
  guard,
  write,
} from "../../../core";
import { publicId } from "../../../identity";
import { pendingAbsence } from "../../../absence";
export const attendanceReviewAbsenceInput = z.strictObject({
  studentId: student,
  classId: publicId,
  approve: z.boolean(),
});
export async function attendanceReviewAbsence(
  c: Context,
  i: z.output<typeof attendanceReviewAbsenceInput>,
) {
  allow(c);
  return write(c, "attendance.reviewAbsence", i.classId, [
    stmt(
      c,
      `UPDATE @absence_request SET decision=?,reviewed_by=?,reviewed_at=?
 WHERE (session_id,person_id) IN (SELECT s.id,p.id ${pendingAbsence} AND s.public_id=? AND r.student_id=?)`,
      i.approve ? "excused" : "absent",
      c.userId,
      Date.now(),
      i.classId,
      i.studentId,
    ),
    guard(c),
    stmt(
      c,
      `INSERT INTO @attendance(session_id,person_id,status,recorded_by)
 SELECT s.id,q.person_id,q.decision,q.reviewed_by FROM @absence_request q
 JOIN @classSession s ON s.id=q.session_id JOIN @registration r ON r.person_id=q.person_id
 WHERE s.public_id=? AND r.student_id=? AND s.state IN ('active','completed')`,
      i.classId,
      i.studentId,
    ),
  ]);
}
