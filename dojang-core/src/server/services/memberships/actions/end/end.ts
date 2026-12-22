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

export const membershipsEndInput = z.strictObject({
  id: amount,
  end: z.iso.date(),
});
export async function membershipsEnd(
  c: Context,
  i: z.output<typeof membershipsEndInput>,
) {
  allow(c, "staff");
  return write(c, "memberships.end", String(i.id), [
    stmt(c, "UPDATE @membership SET ends_on=? WHERE id=?", i.end, i.id),
    guard(c),
  ]);
}
