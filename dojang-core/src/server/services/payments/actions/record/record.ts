import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, id, name, amount } from "../../../core";
import { pay } from "../../../finance";
export const paymentsRecordInput = z.strictObject({
  feeId: publicId,
  amount,
  method: z.enum(["cash", "transfer", "terminal", "other"]),
  reference: name.optional(),
  idempotencyKey: id,
});
export async function paymentsRecord(
  c: Context,
  input: z.output<typeof paymentsRecordInput>,
) {
  allow(c, "staff");
  const i = { ...input, feeId: await resolveId(c, "fee", input.feeId) };

  return pay(c, i);
}
