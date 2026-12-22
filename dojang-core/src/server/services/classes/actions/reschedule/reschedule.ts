import {
  type Context,
  allow,
  z,
  id,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const classesRescheduleInput = z.strictObject({
  classId: id,
  start: z.number().int().positive(),
  end: z.number().int().positive(),
  reason: name,
});
export async function classesReschedule(
  c: Context,
  i: z.output<typeof classesRescheduleInput>,
) {
  allow(c, "staff");
  return write(
    c,
    "classes.reschedule",
    i.classId,
    [
      stmt(
        c,
        "INSERT INTO @schedule_exception SELECT id,start_time,? FROM @classSession WHERE public_id=? AND state='scheduled' ON CONFLICT(session_id) DO UPDATE SET reason=excluded.reason",
        i.reason,
        i.classId,
      ),
      guard(c),
      stmt(
        c,
        "UPDATE @classSession SET start_time=?,end_time=? WHERE public_id=? AND state='scheduled'",
        i.start,
        i.end,
        i.classId,
      ),
      guard(c),
    ],
    i.reason,
  );
}
