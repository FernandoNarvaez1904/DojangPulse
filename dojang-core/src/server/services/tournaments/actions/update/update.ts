import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const tournamentsUpdateInput = z.strictObject({
  revision: z.number().int().positive(),
  id: publicId,
  name,
  date: z.iso.date(),
  location: name.nullable(),
});
export async function tournamentsUpdate(
  c: Context,
  input: z.output<typeof tournamentsUpdateInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "tournament", input.id) };

  return write(c, "tournaments.update", input.id, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @tournament WHERE public_id=? AND revision=?)",
      input.id,
      i.revision,
    ),
    stmt(
      c,
      "UPDATE @tournament SET revision=revision+1,name=?,date=?,location=? WHERE id=? AND archived_at IS NULL",
      i.name,
      i.date,
      i.location,
      i.id,
    ),
    guard(c),
  ]);
}
