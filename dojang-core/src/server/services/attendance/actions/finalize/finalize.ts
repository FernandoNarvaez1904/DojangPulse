import { pendingAbsence } from "../../../absence";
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

export const attendanceFinalizeInput = z.strictObject({
  classId: publicId,
  markRemainingAbsent: z.boolean(),
});
export async function attendanceFinalize(
  c: Context,
  i: z.output<typeof attendanceFinalizeInput>,
) {
  allow(c);
  const s = await lesson(c, i.classId);
  return write(c, "attendance.finalize", i.classId, [
    guard(c, `NOT EXISTS(SELECT 1 ${pendingAbsence} AND s.id=?)`, Number(s.id)),
    stmt(
      c,
      "UPDATE @classSession SET revision=revision+1,state='completed' WHERE id=? AND state='active'",
      Number(s.id),
    ),
    guard(c),
    ...(i.markRemainingAbsent
      ? [
          stmt(
            c,
            "INSERT INTO @attendance(session_id,person_id,status,recorded_by) SELECT session_id,person_id,'absent',? FROM @class_roster WHERE session_id=? ON CONFLICT(session_id,person_id) DO NOTHING",
            c.userId,
            Number(s.id),
          ),
        ]
      : []),
    guard(
      c,
      "NOT EXISTS(SELECT person_id FROM @class_roster WHERE session_id=? EXCEPT SELECT person_id FROM @attendance WHERE session_id=?)",
      Number(s.id),
      Number(s.id),
    ),
  ]);
}
