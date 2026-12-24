import { type Context, z, allow, student, rows, person } from "../../../core";
import { range, order, times } from "../../../browse";
export const billingGetTransactionsInput = z.strictObject({
  studentId: student,
  ...range,
  kind: z.enum(["payment", "reversal", "adjustment"]).optional(),
});
export async function billingGetTransactions(
  c: Context,
  i: z.output<typeof billingGetTransactionsInput>,
) {
  allow(c, "staff");

  const p = await person(c, i.studentId),
    sort = order(i.sort);
  return rows(
    c,
    `WITH fees AS (SELECT f.id,f.public_id feeId,f.period,m.currency FROM @fee f JOIN @membership m ON m.id=f.membership_id WHERE m.person_id=?),
entries AS (
 SELECT 'payment' kind,f.feeId,p.public_id paymentId,r.public_id receiptId,f.period,f.currency,p.amount_minor amountMinor,NULL reason,p.method,json_extract(r.snapshot,'$.actor') actor,p.recorded_at,p.id seq FROM fees f JOIN @payment p ON p.fee_id=f.id LEFT JOIN @receipt r ON r.payment_id=p.id
 UNION ALL SELECT 'reversal',f.feeId,p.public_id,r.public_id,f.period,f.currency,-v.amount,v.reason,p.method,v.actor,v.recorded_at,v.id FROM fees f JOIN @payment p ON p.fee_id=f.id JOIN @payment_reversal v ON v.payment_id=p.id LEFT JOIN @receipt r ON r.payment_id=p.id
 UNION ALL SELECT 'adjustment',f.feeId,NULL,NULL,f.period,f.currency,a.amount,a.reason,NULL,a.actor,a.recorded_at,a.id FROM fees f JOIN @fee_adjustment a ON a.fee_id=f.id)
 SELECT * FROM entries WHERE recorded_at>=? AND recorded_at<? AND (? IS NULL OR kind=?) ORDER BY recorded_at ${sort},kind ${sort},seq ${sort} LIMIT ? OFFSET ?`,
    p,
    ...(await times(c, i)),
    i.kind ?? null,
    i.kind ?? null,
    i.limit + 1,
    c.position ?? 0,
  );
}
