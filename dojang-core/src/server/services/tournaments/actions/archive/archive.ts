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

export const tournamentsArchiveInput = z.strictObject({ id: amount });
export async function tournamentsArchive(
  c: Context,
  i: z.output<typeof tournamentsArchiveInput>,
) {
  allow(c, "staff");
  return write(c, "tournaments.archive", String(i.id), [
    stmt(
      c,
      "UPDATE @tournament SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
