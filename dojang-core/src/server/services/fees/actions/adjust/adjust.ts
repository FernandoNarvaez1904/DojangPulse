import { correction } from "../../../finance";
import { type Context, allow, z, name, amount, stmt } from "../../../core";

export const feesAdjustInput = z.strictObject({
  feeId: amount,
  delta: z
    .number()
    .int()
    .min(-1e12)
    .max(1e12)
    .refine((x) => x !== 0),
  reason: name,
  idempotencyKey: z.string().min(1).max(64),
});
export async function feesAdjust(
  c: Context,
  i: z.output<typeof feesAdjustInput>,
) {
  allow(c);
  return correction(c, "fees.adjust", i, String(i.feeId), [
    stmt(
      c,
      "INSERT INTO @fee_adjustment(fee_id,amount,reason,actor,recorded_at) VALUES(?,?,?,?,?)",
      i.feeId,
      i.delta,
      i.reason,
      c.userId,
      Date.now(),
    ),
  ]);
}
