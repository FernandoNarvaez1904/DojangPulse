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

export const accountsRestoreInput = z.strictObject({ id, reason: name });
export async function accountsRestore(
  c: Context,
  i: z.output<typeof accountsRestoreInput>,
) {
  allow(c);
  if (i.id === c.userId) fail("FORBIDDEN");
  return write(
    c,
    "accounts.restore",
    i.id,
    [
      stmt(c, "UPDATE @user SET banned=0 WHERE id=?", i.id),
      guard(c),
      stmt(c, "DELETE FROM @session WHERE user_id=?", i.id),
    ],
    i.reason,
  );
}
