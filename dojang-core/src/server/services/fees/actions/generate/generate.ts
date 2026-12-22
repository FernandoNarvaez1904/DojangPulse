import { type Context, allow, z, amount } from "../../../core";
import { generate } from "../../../finance";
export const feesGenerateInput = z.strictObject({
  membershipId: amount,
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
export async function feesGenerate(
  c: Context,
  i: z.output<typeof feesGenerateInput>,
) {
  allow(c);
  return generate(c, i.membershipId, i.period);
}
