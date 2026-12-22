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

export const ranksArchiveInput = z.strictObject({ id: amount });
export async function ranksArchive(
  c: Context,
  i: z.output<typeof ranksArchiveInput>,
) {
  allow(c);
  return write(c, "ranks.archive", String(i.id), [
    stmt(
      c,
      "UPDATE @ranks SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
