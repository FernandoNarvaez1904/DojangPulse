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

export const requirementsUpdateInput = z.strictObject({
  id: amount,
  name,
  level: z.number().int().nonnegative(),
});
export async function requirementsUpdate(
  c: Context,
  i: z.output<typeof requirementsUpdateInput>,
) {
  allow(c);
  return write(c, "requirements.update", String(i.id), [
    stmt(
      c,
      "UPDATE @rankRequirement SET name=?,levelNeeded=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.level,
      i.id,
    ),
    guard(c),
  ]);
}
