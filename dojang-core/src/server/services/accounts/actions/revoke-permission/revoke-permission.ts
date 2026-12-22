import {
  type Context,
  allow,
  z,
  id,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const accountsRevokePermissionInput = z.strictObject({
  userId: id,
  permission: z.enum(["promotions.approve", "medical.read", "medical.update"]),
  reason: name,
});
export async function accountsRevokePermission(
  c: Context,
  i: z.output<typeof accountsRevokePermissionInput>,
) {
  allow(c);
  return write(
    c,
    "accounts.revokePermission",
    i.userId,
    [
      stmt(
        c,
        "DELETE FROM @permission_grant WHERE user_id=? AND permission=?",
        i.userId,
        i.permission,
      ),
      guard(c),
    ],
    i.reason,
  );
}
