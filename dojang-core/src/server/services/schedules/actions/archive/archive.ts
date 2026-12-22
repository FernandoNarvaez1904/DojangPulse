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

export const schedulesArchiveInput = z.strictObject({ id: amount });
export async function schedulesArchive(
  c: Context,
  i: z.output<typeof schedulesArchiveInput>,
) {
  allow(c, "staff");
  return write(c, "schedules.archive", String(i.id), [
    stmt(
      c,
      "UPDATE @schedule SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
