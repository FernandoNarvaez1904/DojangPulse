import { billingClock } from "../../../balances";
import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, one } from "../../../core";

export const feesGetInput = z.strictObject({ id: publicId });
export async function feesGet(
  c: Context,
  input: z.output<typeof feesGetInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "fee", input.id) };

  return one(
    c,
    "SELECT *, (outstanding>0 AND due_on<?) overdue FROM @balance WHERE id=?",
    (await billingClock(c)).cutoff,
    i.id,
  );
}
