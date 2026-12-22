import { type Context, allow, z, id, page, rows } from "../../../core";

export const contactsListInput = z.strictObject({ ...page });
export async function contactsList(
  c: Context,
  i: z.output<typeof contactsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @contacts WHERE archived_at IS NULL AND id>? ORDER BY id LIMIT ?",
    i.after,
    i.limit,
  );
}
