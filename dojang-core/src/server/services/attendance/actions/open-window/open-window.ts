import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  ulid,
  stmt,
  guard,
  write,
  lesson,
} from "../../../core";

export const attendanceOpenWindowInput = z.strictObject({ classId: publicId });
export async function attendanceOpenWindow(
  c: Context,
  i: z.output<typeof attendanceOpenWindowInput>,
) {
  allow(c, "coach", "staff");
  await lesson(c, i.classId);
  return write(c, "attendance.openWindow", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET revision=revision+1,window_id=? WHERE public_id=? AND state ='active'",
      ulid(),
      i.classId,
    ),
    guard(c),
  ]);
}
