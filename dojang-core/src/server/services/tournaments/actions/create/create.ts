import {
  type Context,
  allow,
  z,
  id,
  name,
  ulid,
  stmt,
  write,
} from "../../../core";

export const tournamentsCreateInput = z.strictObject({
  name,
  location: name.optional(),
  date: z.iso.date(),
});
export async function tournamentsCreate(
  c: Context,
  i: z.output<typeof tournamentsCreateInput>,
) {
  allow(c, "staff");
  const key = ulid();
  return write(c, "tournaments.create", key, [
    stmt(
      c,
      "INSERT INTO @tournament(public_id,name,location,date) VALUES(?,?,?,?) RETURNING id,public_id",
      key,
      i.name,
      i.location ?? null,
      i.date,
    ),
  ]);
}
