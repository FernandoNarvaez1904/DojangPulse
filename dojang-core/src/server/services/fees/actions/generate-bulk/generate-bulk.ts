import { type Context, z, allow, fail } from "../../../core";

import { generateMany } from "../../../finance";
import { resolveMany, publicId } from "../../../identity";
export const feesGenerateBulkInput = z.strictObject({
  membershipIds: z.array(publicId).min(1).max(50),
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});
export async function feesGenerateBulk(
  c: Context,
  i: z.output<typeof feesGenerateBulkInput>,
) {
  allow(c);

  if (new Set(i.membershipIds).size !== i.membershipIds.length)
    fail("BAD_REQUEST");
  const keys = await resolveMany(c, "membership", i.membershipIds);
  const charges = await generateMany(c, keys, i.period);
  return { generated: charges.length, skipped: keys.length - charges.length };
}
