import {
  type Context,
  allow,
  z,
  id,
  name,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const groupsUpdateInput = z.strictObject({ id: amount, name });
export async function groupsUpdate(
  c: Context,
  i: z.output<typeof groupsUpdateInput>,
) {
  allow(c, "staff");
  return write(c, "groups.update", String(i.id), [
    stmt(
      c,
      "UPDATE @groups SET name=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.id,
    ),
    guard(c),
  ]);
}
