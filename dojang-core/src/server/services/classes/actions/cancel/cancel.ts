import {
  type Context,
  allow,
  z,
  id,
  name,
  stmt,
  guard,
  write,
  lesson,
} from "../../../core";

export const classesCancelInput = z.strictObject({ classId: id, reason: name });
export async function classesCancel(
  c: Context,
  i: z.output<typeof classesCancelInput>,
) {
  allow(c, "coach", "staff");
  await lesson(c, i.classId);
  return write(c, "classes.cancel", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET state='cancelled',window_id=NULL,reason=? WHERE public_id=? AND state IN ('active','scheduled')",
      i.reason,
      i.classId,
    ),
    guard(c),
  ]);
}
