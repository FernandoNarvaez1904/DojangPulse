import { changePermission, permission } from "../../../../api/policy";
import { type Context, allow, z, id, name } from "../../../core";

export const accountsGrantPermissionInput = z.strictObject({
  userId: id,
  permission,
  reason: name,
});
export async function accountsGrantPermission(
  c: Context,
  i: z.output<typeof accountsGrantPermissionInput>,
) {
  allow(c);
  return changePermission(c, i, true);
}
