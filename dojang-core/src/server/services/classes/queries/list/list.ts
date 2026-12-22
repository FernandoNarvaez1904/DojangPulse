import { type Context, allow, z, id, page, rows } from "../../../core";

export const classesListInput = z.strictObject({ ...page });
export async function classesList(
  c: Context,
  i: z.output<typeof classesListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT id,public_id,start_time,end_time,state FROM @classSession WHERE id>? ORDER BY id LIMIT ?",
    i.after,
    i.limit,
  );
}
