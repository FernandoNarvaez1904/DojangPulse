import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const requirementsArchiveInput = z.strictObject({ id: publicId });
export async function requirementsArchive(
  c: Context,
  input: z.output<typeof requirementsArchiveInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "rankRequirement", input.id) };

  return write(c, "requirements.archive", input.id, [
    stmt(
      c,
      "UPDATE @rankRequirement SET revision=revision+1,archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
