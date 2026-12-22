import {
  type Context,
  allow,
  z,
  id,
  name,
  stmt,
  guard,
  write,
  fail,
} from "../../../core";

export const accountsSuspendInput = z.strictObject({ id, reason: name });
export async function accountsSuspend(
  c: Context,
  i: z.output<typeof accountsSuspendInput>,
) {
  allow(c);
  if (i.id === c.userId) fail("FORBIDDEN");
  return write(
    c,
    "accounts.suspend",
    i.id,
    [
      stmt(c, "UPDATE @user SET banned=1 WHERE id=?", i.id),
      guard(c),
      stmt(c, "DELETE FROM @session WHERE user_id=?", i.id),
    ],
    i.reason,
  );
}
