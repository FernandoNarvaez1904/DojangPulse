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

export const requirementsUpdateInput = z.strictObject({
  revision: z.number().int().positive(),
  id: publicId,
  name,
  level: z.number().int().nonnegative(),
});
export async function requirementsUpdate(
  c: Context,
  input: z.output<typeof requirementsUpdateInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "rankRequirement", input.id) };

  return write(c, "requirements.update", input.id, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @rankRequirement WHERE public_id=? AND revision=?)",
      input.id,
      i.revision,
    ),
    stmt(
      c,
      "UPDATE @rankRequirement SET revision=revision+1,name=?,levelNeeded=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.level,
      i.id,
    ),
    guard(c),
  ]);
}
