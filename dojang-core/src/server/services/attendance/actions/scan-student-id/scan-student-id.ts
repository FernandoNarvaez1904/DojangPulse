import { publicId } from "../../../identity";
import { type Context, allow, z, id, student, lesson } from "../../../core";
import { record } from "../../../checkin";
export const attendanceScanStudentIdInput = z.strictObject({
  classId: publicId,
  studentId: student,
  method: z.enum(["barcode", "student_qr"]),
  idempotencyKey: id,
});
export async function attendanceScanStudentId(
  c: Context,
  i: z.output<typeof attendanceScanStudentIdInput>,
) {
  allow(c, "coach", "staff");
  return record(
    c,
    await lesson(c, i.classId),
    [{ studentId: i.studentId, status: "present" }],
    i.method,
    undefined,
    i.idempotencyKey,
  );
}
