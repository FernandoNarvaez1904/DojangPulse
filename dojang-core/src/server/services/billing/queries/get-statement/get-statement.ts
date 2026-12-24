import { type Context, z, student, linked } from "../../../core";
import { balances, billingFilters } from "../../../balances";
export const billingGetStatementInput = z.strictObject({
  ...billingFilters,
  studentId: student,
});
export async function billingGetStatement(
  c: Context,
  i: z.output<typeof billingGetStatementInput>,
) {
  return balances(c, i, await linked(c, i.studentId, true));
}
