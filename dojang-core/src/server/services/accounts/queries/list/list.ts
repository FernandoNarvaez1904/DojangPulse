import { type Context, allow, z, id, name, page, rows } from "../../../core";

export const accountsListInput = z.strictObject({ ...page });
export async function accountsList(
  c: Context,
  i: z.output<typeof accountsListInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT id,name,email,role,banned FROM @user ORDER BY id LIMIT ? OFFSET ?",
    i.limit,
    i.after,
  );
}
