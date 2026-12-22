import { type Context, z, id, student, rows, linked } from "../../../core";

export const billingGetStudentBalanceInput = z.strictObject({
  studentId: student,
});
export async function billingGetStudentBalance(
  c: Context,
  i: z.output<typeof billingGetStudentBalanceInput>,
) {
  return rows(
    c,
    "SELECT currency,sum(outstanding) outstanding FROM @balance b JOIN @membership m ON m.id=b.membership_id WHERE m.person_id=? GROUP BY currency",
    await linked(c, i.studentId, true),
  );
}
