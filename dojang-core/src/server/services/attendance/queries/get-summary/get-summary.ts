import { publicId } from "../../../identity";
import { type Context, allow, z, rows, lesson } from "../../../core";

export const attendanceGetSummaryInput = z.strictObject({ classId: publicId });
export async function attendanceGetSummary(
  c: Context,
  i: z.output<typeof attendanceGetSummaryInput>,
) {
  allow(c);
  const s = await lesson(c, i.classId);
  return rows(
    c,
    "SELECT CASE WHEN a.late=1 THEN 'late' ELSE coalesce(status,'unmarked') END status,count(*) total FROM @class_roster cr LEFT JOIN @attendance a USING(session_id,person_id) WHERE cr.session_id=? GROUP BY 1",
    Number(s.id),
  );
}
