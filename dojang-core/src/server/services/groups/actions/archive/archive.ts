import {
  type Context,
  allow,
  z,
  id,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const groupsArchiveInput = z.strictObject({ id: amount });
export async function groupsArchive(
  c: Context,
  i: z.output<typeof groupsArchiveInput>,
) {
  allow(c, "staff");
  return write(c, "groups.archive", String(i.id), [
    stmt(
      c,
      "UPDATE @groups SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
