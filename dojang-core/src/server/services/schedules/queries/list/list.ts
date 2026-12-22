import { type Context, allow, z, id, page, rows } from "../../../core";

export const schedulesListInput = z.strictObject({ ...page });
export async function schedulesList(
  c: Context,
  i: z.output<typeof schedulesListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @schedule WHERE archived_at IS NULL AND id>? ORDER BY id LIMIT ?",
    i.after,
    i.limit,
  );
}
