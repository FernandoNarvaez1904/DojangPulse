import { publicId } from "../../../identity";
import { correction } from "../../../finance";
import {
  type Context,
  allow,
  z,
  name,
  amount,
  stmt,
  guard,
} from "../../../core";

export const paymentsReverseInput = z.strictObject({
  paymentId: publicId,
  amount,
  reason: name,
  idempotencyKey: z.string().min(1).max(64),
});
export async function paymentsReverse(
  c: Context,
  i: z.output<typeof paymentsReverseInput>,
) {
  allow(c);
  return correction(c, "payments.reverse", i, i.paymentId, [
    stmt(
      c,
      "INSERT INTO @payment_reversal(payment_id,amount,reason,actor,recorded_at) SELECT id,?,?,?,? FROM @payment WHERE public_id=?",
      i.amount,
      i.reason,
      c.userId,
      Date.now(),
      i.paymentId,
    ),
    guard(c),
  ]);
}
