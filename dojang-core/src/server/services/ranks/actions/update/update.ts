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

export const ranksUpdateInput = z.strictObject({ id: amount, name });
export async function ranksUpdate(
  c: Context,
  i: z.output<typeof ranksUpdateInput>,
) {
  allow(c);
  return write(c, "ranks.update", String(i.id), [
    stmt(
      c,
      "UPDATE @ranks SET name=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.id,
    ),
    guard(c),
  ]);
}
