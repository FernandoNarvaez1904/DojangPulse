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

export const membershipsPauseInput = z.strictObject({ id: amount });
export async function membershipsPause(
  c: Context,
  i: z.output<typeof membershipsPauseInput>,
) {
  allow(c, "staff");
  return write(c, "memberships.pause", String(i.id), [
    stmt(c, "UPDATE @membership SET paused=1 WHERE id=?", i.id),
    guard(c),
  ]);
}
