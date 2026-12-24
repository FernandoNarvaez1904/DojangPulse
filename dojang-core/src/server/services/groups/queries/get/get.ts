import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const groupsGetInput = z.strictObject({ id: publicId });
export async function groupsGet(
  c: Context,
  input: z.output<typeof groupsGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "groups", input.id) };

  return one(c, "SELECT * FROM @groups WHERE id=?", i.id);
}
