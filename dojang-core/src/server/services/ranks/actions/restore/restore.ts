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

export const ranksRestoreInput = z.strictObject({ id: amount });
export async function ranksRestore(
  c: Context,
  i: z.output<typeof ranksRestoreInput>,
) {
  allow(c);
  return write(c, "ranks.restore", String(i.id), [
    stmt(
      c,
      "UPDATE @ranks SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
