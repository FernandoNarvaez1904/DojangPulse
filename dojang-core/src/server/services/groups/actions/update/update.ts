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

export const groupsUpdateInput = z.strictObject({
  revision: z.number().int().positive(),
  id: publicId,
  name,
});
export async function groupsUpdate(
  c: Context,
  input: z.output<typeof groupsUpdateInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "groups", input.id) };

  return write(c, "groups.update", input.id, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @groups WHERE public_id=? AND revision=?)",
      input.id,
      i.revision,
    ),
    stmt(
      c,
      "UPDATE @groups SET revision=revision+1,name=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.id,
    ),
    guard(c),
  ]);
}
