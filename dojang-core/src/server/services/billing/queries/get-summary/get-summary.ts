import { type Context, allow, z, id, rows } from "../../../core";

export const billingGetSummaryInput = z.strictObject({
  period: z.string().regex(/^\d{4}-\d{2}$/),
});
export async function billingGetSummary(
  c: Context,
  i: z.output<typeof billingGetSummaryInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT currency,sum(outstanding) outstanding,count(*) fees FROM @balance b JOIN @membership m ON m.id=b.membership_id WHERE period=? GROUP BY currency",
    i.period,
  );
}
