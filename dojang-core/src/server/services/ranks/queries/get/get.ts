import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const ranksGetInput = z.strictObject({ id: publicId });
export async function ranksGet(
  c: Context,
  input: z.output<typeof ranksGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "ranks", input.id) };

  return one(c, "SELECT * FROM @ranks WHERE id=?", i.id);
}
