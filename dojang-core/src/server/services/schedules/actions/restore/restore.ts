import {
  type Context,
  allow,
  z,
  id,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const schedulesRestoreInput = z.strictObject({ id: amount });
export async function schedulesRestore(
  c: Context,
  i: z.output<typeof schedulesRestoreInput>,
) {
  allow(c, "staff");
  return write(c, "schedules.restore", String(i.id), [
    stmt(
      c,
      "UPDATE @schedule SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
