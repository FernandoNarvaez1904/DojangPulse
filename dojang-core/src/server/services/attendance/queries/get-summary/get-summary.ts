import { publicId } from "../../../identity";
import { type Context, allow, z, rows, lesson } from "../../../core";

export const attendanceGetSummaryInput = z.strictObject({ classId: publicId });
export async function attendanceGetSummary(
  c: Context,
  i: z.output<typeof attendanceGetSummaryInput>,
) {
  allow(c, "coach", "staff");
  const s = await lesson(c, i.classId);
  return rows(
    c,
    "SELECT coalesce(status,'unmarked') status,count(*) total FROM @class_roster cr LEFT JOIN @attendance a USING(session_id,person_id) WHERE cr.session_id=? GROUP BY status",
    Number(s.id),
  );
}
