import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const membershipsEndInput = z.strictObject({
  id: publicId,
  end: z.iso.date(),
});
export async function membershipsEnd(
  c: Context,
  input: z.output<typeof membershipsEndInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "membership", input.id) };

  return write(c, "memberships.end", input.id, [
    stmt(
      c,
      "UPDATE @membership SET revision=revision+1,ends_on=? WHERE id=?",
      i.end,
      i.id,
    ),
    guard(c),
  ]);
}
