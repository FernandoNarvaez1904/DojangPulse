import {
  type Context,
  allow,
  z,
  id,
  ulid,
  stmt,
  guard,
  write,
  lesson,
} from "../../../core";

export const attendanceOpenWindowInput = z.strictObject({ classId: id });
export async function attendanceOpenWindow(
  c: Context,
  i: z.output<typeof attendanceOpenWindowInput>,
) {
  allow(c, "coach", "staff");
  await lesson(c, i.classId);
  return write(c, "attendance.openWindow", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET window_id=? WHERE public_id=? AND state ='active'",
      ulid(),
      i.classId,
    ),
    guard(c),
  ]);
}
