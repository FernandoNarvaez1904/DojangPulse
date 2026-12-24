import { operations, permitted, permissionsFor } from "../../../../api/policy";
import { type Context, z } from "../../../core";

export const meGetPermissionsInput = z.strictObject({});
export async function meGetPermissions(
  c: Context,
  i: z.output<typeof meGetPermissionsInput>,
) {
  const access = await permissionsFor(c);
  return {
    roles: c.roles,
    grants: [...access].filter((key) => !key.startsWith("deny:")),
    operations: operations.filter((op) => permitted(c.roles, op, access)),
  };
}
