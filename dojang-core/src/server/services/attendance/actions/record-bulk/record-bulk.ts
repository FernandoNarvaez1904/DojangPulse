import { type Context, allow, z, id, student, lesson } from "../../../core";
import { record } from "../../../checkin";
export const attendanceRecordBulkInput = z.strictObject({
  classId: id,
  marks: z
    .array(
      z.strictObject({
        studentId: student,
        status: z.enum(["present", "absent", "excused"]),
      }),
    )
    .min(1)
    .max(50),
});
export async function attendanceRecordBulk(
  c: Context,
  i: z.output<typeof attendanceRecordBulkInput>,
) {
  allow(c, "coach", "staff");
  return record(c, await lesson(c, i.classId), i.marks, "manual");
}
