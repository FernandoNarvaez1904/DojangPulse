import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, stmt, guard, write } from "../../../core";

export const schedulesArchiveInput = z.strictObject({ id: publicId });
export async function schedulesArchive(
  c: Context,
  input: z.output<typeof schedulesArchiveInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "schedule", input.id) };

  return write(c, "schedules.archive", input.id, [
    stmt(
      c,
      "UPDATE @schedule SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
