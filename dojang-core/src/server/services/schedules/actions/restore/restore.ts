import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const schedulesRestoreInput = z.strictObject({ id: publicId });
export async function schedulesRestore(
  c: Context,
  input: z.output<typeof schedulesRestoreInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "schedule", input.id) };

  return write(c, "schedules.restore", input.id, [
    stmt(
      c,
      "UPDATE @schedule SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
