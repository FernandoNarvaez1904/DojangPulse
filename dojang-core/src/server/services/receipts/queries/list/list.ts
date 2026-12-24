import { range, order, times } from "../../../browse";
import { type Context, z, student, rows, linked } from "../../../core";

export const receiptsListInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function receiptsList(
  c: Context,
  i: z.output<typeof receiptsListInput>,
) {
  const sort = order(i.sort);
  return rows(
    c,
    `SELECT r.id,r.public_id,p.amount_minor,p.recorded_at,coalesce((SELECT sum(amount) FROM @payment_reversal WHERE payment_id=p.id),0) reversed FROM @receipt r JOIN @payment p ON p.id=r.payment_id JOIN @fee f ON f.id=p.fee_id JOIN @membership m ON m.id=f.membership_id WHERE m.person_id=? AND p.recorded_at>=? AND p.recorded_at<? ORDER BY p.recorded_at ${sort},r.id ${sort} LIMIT ? OFFSET ?`,
    await linked(c, i.studentId, true),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
