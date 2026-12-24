import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const membershipsResumeInput = z.strictObject({ id: publicId });
export async function membershipsResume(
  c: Context,
  input: z.output<typeof membershipsResumeInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "membership", input.id) };

  return write(c, "memberships.resume", input.id, [
    stmt(
      c,
      "UPDATE @membership SET revision=revision+1,paused=0 WHERE id=?",
      i.id,
    ),
    guard(c),
  ]);
}
