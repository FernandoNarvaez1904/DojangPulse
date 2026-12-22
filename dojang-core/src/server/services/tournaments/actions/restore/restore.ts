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

export const tournamentsRestoreInput = z.strictObject({ id: amount });
export async function tournamentsRestore(
  c: Context,
  i: z.output<typeof tournamentsRestoreInput>,
) {
  allow(c, "staff");
  return write(c, "tournaments.restore", String(i.id), [
    stmt(
      c,
      "UPDATE @tournament SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
