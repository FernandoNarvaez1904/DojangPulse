import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z } from "../../../core";
import { expand } from "../../../calendar";
export const schedulesGenerateInput = z.strictObject({ id: publicId });
export async function schedulesGenerate(
  c: Context,
  input: z.output<typeof schedulesGenerateInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "schedule", input.id) };

  await expand(c, i.id);
  return { ok: true };
}
