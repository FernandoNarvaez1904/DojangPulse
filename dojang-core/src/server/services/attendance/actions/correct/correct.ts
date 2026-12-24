import { publicId } from "../../../identity";
import { type Context, allow, z, name, student, amount } from "../../../core";
import { correct } from "../../../checkin";
export const attendanceCorrectInput = z.strictObject({
  classId: publicId,
  reason: name,
  revision: amount,
  studentId: student,
  status: z.enum(["present", "absent", "excused"]),
});
export async function attendanceCorrect(
  c: Context,
  i: z.output<typeof attendanceCorrectInput>,
) {
  allow(c, "coach", "staff");
  return correct(c, i);
}
