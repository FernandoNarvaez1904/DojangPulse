import { type Context, z, allow } from "../../../core";
import { balances, billingFilters } from "../../../balances";
export const feesGetOutstandingInput = z.strictObject({ ...billingFilters });
export async function feesGetOutstanding(
  c: Context,
  i: z.output<typeof feesGetOutstandingInput>,
) {
  allow(c, "staff");
  return balances(c, i, null);
}
