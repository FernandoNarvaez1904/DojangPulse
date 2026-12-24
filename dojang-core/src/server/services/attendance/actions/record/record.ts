import { publicId } from "../../../identity";
import { type Context, allow, z, student, lesson } from "../../../core";
import { record } from "../../../checkin";
export const attendanceRecordInput = z.strictObject({
  classId: publicId,
  studentId: student,
  status: z.enum(["present", "absent", "excused"]),
});
export async function attendanceRecord(
  c: Context,
  i: z.output<typeof attendanceRecordInput>,
) {
  allow(c, "coach", "staff");
  return record(c, await lesson(c, i.classId), [i], "manual");
}
