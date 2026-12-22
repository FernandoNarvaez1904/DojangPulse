import { type Context, allow, z, id, lesson } from "../../../core";
import { issue } from "../../../checkin";
export const attendanceGetClassQrInput = z.strictObject({ classId: id });
export async function attendanceGetClassQr(
  c: Context,
  i: z.output<typeof attendanceGetClassQrInput>,
) {
  allow(c, "coach", "staff");
  return issue(c, await lesson(c, i.classId));
}
