import { type Context, allow, z, id, amount } from "../../../core";
import { expand } from "../../../calendar";
export const schedulesGenerateInput = z.strictObject({ id: amount });
export async function schedulesGenerate(
  c: Context,
  i: z.output<typeof schedulesGenerateInput>,
) {
  allow(c, "staff");
  await expand(c, i.id);
  return { ok: true };
}
