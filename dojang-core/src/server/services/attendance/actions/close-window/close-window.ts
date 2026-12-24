import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  stmt,
  guard,
  write,
  lesson,
} from "../../../core";

export const attendanceCloseWindowInput = z.strictObject({ classId: publicId });
export async function attendanceCloseWindow(
  c: Context,
  i: z.output<typeof attendanceCloseWindowInput>,
) {
  allow(c, "coach", "staff");
  await lesson(c, i.classId);
  return write(c, "attendance.closeWindow", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET revision=revision+1,window_id=NULL WHERE public_id=? AND state ='active'",
      i.classId,
    ),
    guard(c),
  ]);
}
