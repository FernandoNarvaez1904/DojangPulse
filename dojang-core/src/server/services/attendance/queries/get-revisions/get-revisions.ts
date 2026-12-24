import { publicId } from "../../../identity";
import { type Context, allow, z, page, rows, lesson } from "../../../core";

export const attendanceGetRevisionsInput = z.strictObject({
  classId: publicId,
  ...page,
});
export async function attendanceGetRevisions(
  c: Context,
  i: z.output<typeof attendanceGetRevisionsInput>,
) {
  allow(c, "coach", "staff");
  const s = await lesson(c, i.classId);
  return rows(
    c,
    "SELECT ar.*,a.person_id FROM @attendance_revision ar JOIN @attendance a ON a.id=ar.attendance_id WHERE session_id=? AND ar.id>? ORDER BY ar.id LIMIT ?",
    Number(s.id),
    c.position ?? 0,
    i.limit + 1,
  );
}
