import { rosterRows } from "../../../roster";
import { publicId } from "../../../identity";
import { type Context, allow, z, lesson } from "../../../core";

export const attendanceGetRosterInput = z.strictObject({ classId: publicId });
export async function attendanceGetRoster(
  c: Context,
  i: z.output<typeof attendanceGetRosterInput>,
) {
  allow(c, "coach", "staff");
  const s = await lesson(c, i.classId);
  return rosterRows(c, Number(s.id));
}
