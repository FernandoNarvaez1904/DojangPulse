import {
  type Context,
  allow,
  z,
  id,
  student,
  page,
  rows,
  person,
} from "../../../core";

export const paymentsListInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function paymentsList(
  c: Context,
  i: z.output<typeof paymentsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT p.id,p.public_id,p.amount_minor,p.method,p.reference,p.recorded_at,f.period FROM @payment p JOIN @fee f ON p.fee_id=f.id JOIN @membership m ON f.membership_id=m.id WHERE m.person_id=? AND p.id>? ORDER BY p.id LIMIT ?",
    await person(c, i.studentId),
    i.after,
    i.limit,
  );
}
