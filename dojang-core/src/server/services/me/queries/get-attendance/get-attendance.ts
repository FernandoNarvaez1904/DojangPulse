import {
  type Context,
  z,
  id,
  student,
  page,
  rows,
  linked,
} from "../../../core";

export const meGetAttendanceInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function meGetAttendance(
  c: Context,
  i: z.output<typeof meGetAttendanceInput>,
) {
  return rows(
    c,
    "SELECT a.id,s.start_time,status FROM @attendance a JOIN @classSession s ON s.id=a.session_id WHERE a.person_id=? AND a.id>? ORDER BY a.id LIMIT ?",
    await linked(c, i.studentId),
    i.after,
    i.limit,
  );
}
