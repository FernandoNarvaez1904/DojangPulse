import { type Context, allow, z, id, name, amount } from "../../../core";
import { pay } from "../../../finance";
export const paymentsRecordInput = z.strictObject({
  feeId: amount,
  amount,
  method: z.enum(["cash", "transfer", "terminal", "other"]),
  reference: name.optional(),
  idempotencyKey: id,
});
export async function paymentsRecord(
  c: Context,
  i: z.output<typeof paymentsRecordInput>,
) {
  allow(c, "staff");
  return pay(c, i);
}
