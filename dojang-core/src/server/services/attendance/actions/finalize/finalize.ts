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

export const attendanceFinalizeInput = z.strictObject({
  classId: id,
  markRemainingAbsent: z.boolean(),
});
export async function attendanceFinalize(
  c: Context,
  i: z.output<typeof attendanceFinalizeInput>,
) {
  allow(c, "coach", "staff");
  const s = await lesson(c, i.classId);
  return write(c, "attendance.finalize", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET state='completed',window_id=NULL WHERE id=? AND state='active'",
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
