import { type Context, z, id, name, one } from "../../../core";

export const meGetProfileInput = z.strictObject({});
export async function meGetProfile(
  c: Context,
  i: z.output<typeof meGetProfileInput>,
) {
  return one(c, "SELECT id,name,email,role FROM @user WHERE id=?", c.userId);
}
