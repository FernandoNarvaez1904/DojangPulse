import { type Context, z, rows } from "../../../core";

export const meGetPermissionsInput = z.strictObject({});
export async function meGetPermissions(
  c: Context,
  i: z.output<typeof meGetPermissionsInput>,
) {
  return {
    roles: c.roles,
    grants: await rows(
      c,
      "SELECT permission FROM @permission_grant WHERE user_id=?",
      c.userId,
    ),
  };
}
