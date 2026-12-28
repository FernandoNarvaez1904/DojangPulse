import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  stmt,
  guard,
  write,
} from "../../../core";

export const schedulesUpdateInput = z.strictObject({
  id: publicId,
  previousName: name.nullable(),
  name: name.nullable(),
});
export async function schedulesUpdate(
  c: Context,
  i: z.output<typeof schedulesUpdateInput>,
) {
  allow(c);
  return write(c, "schedules.update", i.id, [
    stmt(
      c,
      "UPDATE @schedule SET name=? WHERE public_id=? AND name IS ? AND archived_at IS NULL",
      i.name,
      i.id,
      i.previousName,
    ),
    guard(c),
  ]);
}
