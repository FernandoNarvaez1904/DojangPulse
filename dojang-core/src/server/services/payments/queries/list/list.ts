import { range, order, times } from "../../../browse";
import { type Context, allow, z, student, rows, person } from "../../../core";

export const paymentsListInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function paymentsList(
  c: Context,
  i: z.output<typeof paymentsListInput>,
) {
  allow(c, "staff");
  const sort = order(i.sort);
  return rows(
    c,
    `SELECT p.id,p.public_id,p.amount_minor,p.method,p.reference,p.recorded_at,f.period FROM @payment p JOIN @fee f ON p.fee_id=f.id JOIN @membership m ON f.membership_id=m.id WHERE m.person_id=? AND p.recorded_at>=? AND p.recorded_at<? ORDER BY p.recorded_at ${sort},p.id ${sort} LIMIT ? OFFSET ?`,
    await person(c, i.studentId),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
