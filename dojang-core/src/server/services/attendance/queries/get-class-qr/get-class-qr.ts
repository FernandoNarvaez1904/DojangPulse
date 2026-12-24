import { publicId } from "../../../identity";
import { type Context, allow, z, lesson } from "../../../core";
import { issue } from "../../../checkin";
export const attendanceGetClassQrInput = z.strictObject({ classId: publicId });
export async function attendanceGetClassQr(
  c: Context,
  i: z.output<typeof attendanceGetClassQrInput>,
) {
  allow(c, "coach", "staff");
  return issue(c, await lesson(c, i.classId));
}
