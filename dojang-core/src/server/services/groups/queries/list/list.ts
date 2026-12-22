import { type Context, allow, z, id, name, rows } from "../../../core";

export const groupsListInput = z.strictObject({});
export async function groupsList(
  c: Context,
  i: z.output<typeof groupsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT id,name FROM @groups WHERE archived_at IS NULL ORDER BY id",
  );
}
