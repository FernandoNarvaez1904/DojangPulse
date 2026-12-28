import { type Context, z, allow, student, rows } from "../../../core";
import { range, order, times } from "../../../browse";
import { publicId } from "../../../identity";
export const reportsAttendanceInput = z.strictObject({
  ...range,
  studentId: student.optional(),
  groupId: publicId.optional(),
});
export async function reportsAttendance(
  c: Context,
  i: z.output<typeof reportsAttendanceInput>,
) {
  allow(c);

  const sort = order(i.sort);
  return rows(
    c,
    `SELECT r.student_id,p.firstName,p.lastName,count(*) total,sum(a.status='present' AND a.late=0) present,sum(a.late) late,sum(a.status='absent') absent,sum(a.status='excused') excused,
round(100.0*sum(a.status='present')/nullif(sum(a.status<>'excused'),0),2) attendancePercent
FROM @attendance a JOIN @classSession s ON s.id=a.session_id JOIN @persons p ON p.id=a.person_id JOIN @registration r ON r.person_id=p.id
WHERE s.state='completed' AND s.start_time>=? AND s.start_time<? AND (? IS NULL OR r.student_id=?)
AND (? IS NULL OR EXISTS(SELECT 1 FROM @classSessionGroup l JOIN @groups g ON g.id=l.group_id WHERE l.session_id=s.id AND g.public_id=?))
GROUP BY p.id ORDER BY p.lastName ${sort},p.firstName ${sort},p.id ${sort} LIMIT ? OFFSET ?`,
    ...(await times(c, i)),
    i.studentId ?? null,
    i.studentId ?? null,
    i.groupId ?? null,
    i.groupId ?? null,
    i.limit + 1,
    c.position ?? 0,
  );
}
