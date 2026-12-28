import { scheduleDays } from "../../../calendar";
import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const schedulesGetInput = z.strictObject({ id: publicId });
export async function schedulesGet(
  c: Context,
  input: z.output<typeof schedulesGetInput>,
) {
  allow(c);
  const i = { ...input, id: await resolveId(c, "schedule", input.id) };

  const row = await one(c, "SELECT * FROM @schedule WHERE id=?", i.id);
  return { ...row, weekdays: scheduleDays(row) };
}
