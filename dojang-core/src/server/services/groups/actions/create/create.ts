import { type Context, allow, z, name, ulid, stmt, write } from "../../../core";
export const groupsCreateInput = z.strictObject({ name });
export async function groupsCreate(
  c: Context,
  i: z.output<typeof groupsCreateInput>,
) {
  allow(c);
  const key = ulid();
  const [r] = await write(c, "groups.create", key, [
    stmt(
      c,
      "INSERT INTO @groups(name,public_id) VALUES(?,?) RETURNING id,public_id,name",
      i.name,
      key,
    ),
  ]);
  return r!;
}
