import { range, order, times } from "../../../browse";
import { type Context, z, student, rows, linked } from "../../../core";

export const meGetAttendanceInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function meGetAttendance(
  c: Context,
  i: z.output<typeof meGetAttendanceInput>,
) {
  const sort = order(i.sort);
  return rows(
    c,
    `SELECT a.id,s.public_id AS classId,s.start_time,CASE WHEN a.late=1 THEN 'late' ELSE a.status END status FROM @attendance a JOIN @classSession s ON s.id=a.session_id WHERE a.person_id=? AND s.start_time>=? AND s.start_time<? ORDER BY s.start_time ${sort},a.id ${sort} LIMIT ? OFFSET ?`,
    await linked(c, i.studentId),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
