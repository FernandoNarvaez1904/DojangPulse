import {
  type Context,
  allow,
  z,
  id,
  stmt,
  guard,
  write,
  lesson,
} from "../../../core";

export const attendanceCloseWindowInput = z.strictObject({ classId: id });
export async function attendanceCloseWindow(
  c: Context,
  i: z.output<typeof attendanceCloseWindowInput>,
) {
  allow(c, "coach", "staff");
  await lesson(c, i.classId);
  return write(c, "attendance.closeWindow", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET window_id=NULL WHERE public_id=? AND state ='active'",
      i.classId,
    ),
    guard(c),
  ]);
}
