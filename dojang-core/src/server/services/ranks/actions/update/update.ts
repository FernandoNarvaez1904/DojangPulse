import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const ranksUpdateInput = z.strictObject({
  revision: z.number().int().positive(),
  id: publicId,
  name,
});
export async function ranksUpdate(
  c: Context,
  input: z.output<typeof ranksUpdateInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "ranks", input.id) };

  return write(c, "ranks.update", input.id, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @ranks WHERE public_id=? AND revision=?)",
      input.id,
      i.revision,
    ),
    stmt(
      c,
      "UPDATE @ranks SET revision=revision+1,name=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.id,
    ),
    guard(c),
  ]);
}
