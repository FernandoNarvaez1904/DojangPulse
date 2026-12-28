import { type Context, z, allow, rows } from "../../../core";
import { ordered, order } from "../../../browse";
import { publicId } from "../../../identity";
import { pendingAbsence } from "../../../absence";
export const attendanceListAbsencesInput = z.strictObject({
  ...ordered,
  classId: publicId.optional(),
});
export async function attendanceListAbsences(
  c: Context,
  i: z.output<typeof attendanceListAbsencesInput>,
) {
  allow(c);
  return rows(
    c,
    `SELECT s.public_id classId,s.start_time,r.student_id,p.firstName,p.lastName,q.reason ${pendingAbsence}
 AND (? IS NULL OR s.public_id=?) ORDER BY s.start_time ${order(i.sort)},s.id,p.id LIMIT ? OFFSET ?`,
    i.classId ?? null,
    i.classId ?? null,
    i.limit + 1,
    c.position ?? 0,
  );
}
