import {
  type Context,
  z,
  id,
  student,
  amount,
  page,
  rows,
  linked,
} from "../../../core";

export const receiptsListInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function receiptsList(
  c: Context,
  i: z.output<typeof receiptsListInput>,
) {
  return rows(
    c,
    "SELECT r.id,r.public_id,p.amount_minor,p.recorded_at,coalesce((SELECT sum(amount) FROM @payment_reversal WHERE payment_id=p.id),0) reversed FROM @receipt r JOIN @payment p ON p.id=r.payment_id JOIN @fee f ON f.id=p.fee_id JOIN @membership m ON m.id=f.membership_id WHERE m.person_id=? AND r.id>? ORDER BY r.id LIMIT ?",
    await linked(c, i.studentId, true),
    i.after,
    i.limit,
  );
}
