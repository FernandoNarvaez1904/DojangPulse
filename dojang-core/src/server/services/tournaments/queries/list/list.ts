import { type Context, allow, z, id, page, rows } from "../../../core";

export const tournamentsListInput = z.strictObject({ ...page });
export async function tournamentsList(
  c: Context,
  i: z.output<typeof tournamentsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @tournament WHERE archived_at IS NULL AND id>? ORDER BY id LIMIT ?",
    i.after,
    i.limit,
  );
}
