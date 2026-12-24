import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const requirementsRestoreInput = z.strictObject({ id: publicId });
export async function requirementsRestore(
  c: Context,
  input: z.output<typeof requirementsRestoreInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "rankRequirement", input.id) };

  return write(c, "requirements.restore", input.id, [
    stmt(
      c,
      "UPDATE @rankRequirement SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
