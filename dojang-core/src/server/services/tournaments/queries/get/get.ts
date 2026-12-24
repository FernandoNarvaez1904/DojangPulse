import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const tournamentsGetInput = z.strictObject({ id: publicId });
export async function tournamentsGet(
  c: Context,
  input: z.output<typeof tournamentsGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "tournament", input.id) };

  return one(c, "SELECT * FROM @tournament WHERE id=?", i.id);
}
