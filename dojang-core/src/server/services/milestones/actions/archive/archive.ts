import { type Context, z, allow, stmt, write, guard } from "../../../core";
import { publicId } from "../../../identity";
export const milestonesArchiveInput = z.strictObject({ milestoneId: publicId });
export async function milestonesArchive(
  c: Context,
  i: z.output<typeof milestonesArchiveInput>,
) {
  allow(c);
  return write(c, "milestones.archive", i.milestoneId, [
    stmt(
      c,
      "UPDATE @milestone SET archived_at=? WHERE public_id=? AND archived_at IS NULL",
      Date.now(),
      i.milestoneId,
    ),
    guard(c),
  ]);
}
