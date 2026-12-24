import { ordered, order } from "../../../browse";
import { type Context, allow, z, name, rows } from "../../../core";

export const accountsListInput = z.strictObject({
  ...ordered,
  search: name.optional(),
});
export async function accountsList(
  c: Context,
  i: z.output<typeof accountsListInput>,
) {
  allow(c);
  return rows(
    c,
    `SELECT id,name,email,role,banned FROM @user WHERE instr(lower(name||' '||email),lower(?))>0 ORDER BY name COLLATE NOCASE ${order(i.sort)},id ${order(i.sort)} LIMIT ? OFFSET ?`,
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
