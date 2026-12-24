import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const classesRescheduleInput = z.strictObject({
  revision: z.number().int().positive(),
  classId: publicId,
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
      guard(
        c,
        "EXISTS(SELECT 1 FROM @classSession WHERE public_id=? AND revision=?)",
        i.classId,
        i.revision,
      ),
      stmt(
        c,
        "INSERT INTO @schedule_exception SELECT id,start_time,? FROM @classSession WHERE public_id=? AND state='scheduled' ON CONFLICT(session_id) DO UPDATE SET reason=excluded.reason",
        i.reason,
        i.classId,
      ),
      guard(c),
      stmt(
        c,
        "UPDATE @classSession SET revision=revision+1,start_time=?,end_time=? WHERE public_id=? AND state='scheduled'",
        i.start,
        i.end,
        i.classId,
      ),
      guard(c),
    ],
    i.reason,
  );
}
