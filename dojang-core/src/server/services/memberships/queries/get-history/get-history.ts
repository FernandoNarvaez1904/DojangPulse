import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, page, rows } from "../../../core";

export const membershipsGetHistoryInput = z.strictObject({
  id: publicId,
  ...page,
});
export async function membershipsGetHistory(
  c: Context,
  input: z.output<typeof membershipsGetHistoryInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "membership", input.id) };

  return rows(
    c,
    "SELECT * FROM @membership_terms WHERE membership_id=? AND id>? ORDER BY id LIMIT ?",
    i.id,
    c.position ?? 0,
    i.limit + 1,
  );
}
