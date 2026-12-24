import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z } from "../../../core";
import { generate } from "../../../finance";
export const feesGenerateInput = z.strictObject({
  membershipId: publicId,
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
export async function feesGenerate(
  c: Context,
  input: z.output<typeof feesGenerateInput>,
) {
  allow(c);
  const i = {
    ...input,
    membershipId: await resolveId(c, "membership", input.membershipId),
  };

  return generate(c, i.membershipId, i.period);
}
