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

export const groupsRestoreInput = z.strictObject({ id: amount });
export async function groupsRestore(
  c: Context,
  i: z.output<typeof groupsRestoreInput>,
) {
  allow(c, "staff");
  return write(c, "groups.restore", String(i.id), [
    stmt(
      c,
      "UPDATE @groups SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
