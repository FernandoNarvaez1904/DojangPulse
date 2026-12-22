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

export const requirementsRestoreInput = z.strictObject({ id: amount });
export async function requirementsRestore(
  c: Context,
  i: z.output<typeof requirementsRestoreInput>,
) {
  allow(c);
  return write(c, "requirements.restore", String(i.id), [
    stmt(
      c,
      "UPDATE @rankRequirement SET archived_at=? WHERE id=? AND archived_at IS NOT NULL",
      null,
      i.id,
    ),
    guard(c),
  ]);
}
