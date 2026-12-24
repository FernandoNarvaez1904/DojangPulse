import { publicId } from "../../../identity";
import { type Context, allow, z, student, lesson } from "../../../core";
import { record } from "../../../checkin";
export const attendanceRecordBulkInput = z.strictObject({
  classId: publicId,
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
  await record(c, await lesson(c, i.classId), i.marks, "manual");
  return { count: i.marks.length };
}
