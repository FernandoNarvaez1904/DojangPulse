import { type Context, allow, z, id, amount, one } from "../../../core";

export const groupsGetInput = z.strictObject({ id: amount });
export async function groupsGet(
  c: Context,
  i: z.output<typeof groupsGetInput>,
) {
  allow(c, "staff");
  return one(c, "SELECT * FROM @groups WHERE id=?", i.id);
}
