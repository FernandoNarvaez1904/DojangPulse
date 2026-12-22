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

export const requirementsArchiveInput = z.strictObject({ id: amount });
export async function requirementsArchive(
  c: Context,
  i: z.output<typeof requirementsArchiveInput>,
) {
  allow(c);
  return write(c, "requirements.archive", String(i.id), [
    stmt(
      c,
      "UPDATE @rankRequirement SET archived_at=? WHERE id=? AND archived_at IS NULL",
      Date.now(),
      i.id,
    ),
    guard(c),
  ]);
}
