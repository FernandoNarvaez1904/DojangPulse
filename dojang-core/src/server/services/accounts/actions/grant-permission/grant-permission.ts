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

export const accountsGrantPermissionInput = z.strictObject({
  userId: id,
  permission: z.enum(["promotions.approve", "medical.read", "medical.update"]),
  reason: name,
});
export async function accountsGrantPermission(
  c: Context,
  i: z.output<typeof accountsGrantPermissionInput>,
) {
  allow(c);
  return write(
    c,
    "accounts.grantPermission",
    i.userId,
    [
      stmt(
        c,
        "INSERT INTO @permission_grant(user_id,permission) VALUES(?,?)",
        i.userId,
        i.permission,
      ),
      guard(c),
    ],
    i.reason,
  );
}
