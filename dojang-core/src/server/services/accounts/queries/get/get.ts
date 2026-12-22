import { type Context, allow, z, id, name, one } from "../../../core";

export const accountsGetInput = z.strictObject({ id });
export async function accountsGet(
  c: Context,
  i: z.output<typeof accountsGetInput>,
) {
  allow(c);
  return one(c, "SELECT id,name,email,role,banned FROM @user WHERE id=?", i.id);
}
