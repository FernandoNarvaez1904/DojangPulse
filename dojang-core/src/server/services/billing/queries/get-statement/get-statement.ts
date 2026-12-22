import {
  type Context,
  z,
  id,
  student,
  page,
  rows,
  linked,
} from "../../../core";

export const billingGetStatementInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function billingGetStatement(
  c: Context,
  i: z.output<typeof billingGetStatementInput>,
) {
  return rows(
    c,
    "SELECT b.*,m.currency FROM @balance b JOIN @membership m ON m.id=b.membership_id WHERE m.person_id=? AND b.id>? ORDER BY b.id LIMIT ?",
    await linked(c, i.studentId, true),
    i.after,
    i.limit,
  );
}
