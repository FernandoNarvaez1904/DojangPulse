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

export const tournamentsUpdateInput = z.strictObject({
  id: amount,
  name,
  date: z.iso.date(),
  location: name.nullable(),
});
export async function tournamentsUpdate(
  c: Context,
  i: z.output<typeof tournamentsUpdateInput>,
) {
  allow(c, "staff");
  return write(c, "tournaments.update", String(i.id), [
    stmt(
      c,
      "UPDATE @tournament SET name=?,date=?,location=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.date,
      i.location,
      i.id,
    ),
    guard(c),
  ]);
}
