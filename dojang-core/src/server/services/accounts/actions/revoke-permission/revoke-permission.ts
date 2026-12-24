import { changePermission, permission } from "../../../../api/policy";
import { type Context, allow, z, id, name } from "../../../core";

export const accountsRevokePermissionInput = z.strictObject({
  userId: id,
  permission,
  reason: name,
});
export async function accountsRevokePermission(
  c: Context,
  i: z.output<typeof accountsRevokePermissionInput>,
) {
  allow(c);
  return changePermission(c, i, false);
}
