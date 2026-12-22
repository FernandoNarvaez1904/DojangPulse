import { type Context, allow, z, id, stmt, guard, write } from "../../../core";

export const accountsRevokeInvitationInput = z.strictObject({ id });
export async function accountsRevokeInvitation(
  c: Context,
  i: z.output<typeof accountsRevokeInvitationInput>,
) {
  allow(c);
  return write(c, "accounts.revokeInvitation", i.id, [
    stmt(
      c,
      "UPDATE @invitation SET state='revoked' WHERE id=? AND state='pending'",
      i.id,
    ),
    guard(c),
  ]);
}
