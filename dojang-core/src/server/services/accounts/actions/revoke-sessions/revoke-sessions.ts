import {
  type Context,
  allow,
  z,
  id,
  name,
  stmt,
  write,
  fail,
} from "../../../core";

export const accountsRevokeSessionsInput = z.strictObject({ id, reason: name });
export async function accountsRevokeSessions(
  c: Context,
  i: z.output<typeof accountsRevokeSessionsInput>,
) {
  allow(c);
  if (i.id === c.userId) fail("FORBIDDEN");
  return write(
    c,
    "accounts.revokeSessions",
    i.id,
    [stmt(c, "DELETE FROM @session WHERE user_id=?", i.id)],
    i.reason,
  );
}
