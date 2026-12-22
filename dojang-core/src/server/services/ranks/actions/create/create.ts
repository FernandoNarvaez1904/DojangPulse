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

export const ranksCreateInput = z.strictObject({ name });
export async function ranksCreate(
  c: Context,
  i: z.output<typeof ranksCreateInput>,
) {
  allow(c);
  const key = ulid();
  return write(c, "ranks.create", key, [
    stmt(
      c,
      "INSERT INTO @ranks(public_id,name) VALUES(?,?) RETURNING id,public_id",
      key,
      i.name,
    ),
  ]);
}
