import { type Context, allow, z, id, amount, page, rows } from "../../../core";

export const membershipsGetHistoryInput = z.strictObject({
  id: amount,
  ...page,
});
export async function membershipsGetHistory(
  c: Context,
  i: z.output<typeof membershipsGetHistoryInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @membership_terms WHERE membership_id=? AND id>? ORDER BY id LIMIT ?",
    i.id,
    i.after,
    i.limit,
  );
}
