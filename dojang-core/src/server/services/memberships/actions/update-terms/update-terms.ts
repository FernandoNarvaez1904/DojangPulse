import {
  type Context,
  allow,
  z,
  id,
  amount,
  stmt,
  guard,
  write,
  fail,
  settings,
} from "../../../core";
import { Temporal } from "@js-temporal/polyfill";
export const membershipsUpdateTermsInput = z.strictObject({
  id: amount,
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  fee: amount,
});
export async function membershipsUpdateTerms(
  c: Context,
  i: z.output<typeof membershipsUpdateTermsInput>,
) {
  allow(c, "staff");
  const s = await settings(c);
  if (i.period <= Temporal.Now.plainDateISO(s.timezone).toString().slice(0, 7))
    fail("BAD_REQUEST");
  return write(c, "memberships.updateTerms", String(i.id), [
    guard(
      c,
      "NOT EXISTS(SELECT 1 FROM @fee WHERE membership_id=? AND period>=?)",
      i.id,
      i.period,
    ),
    stmt(
      c,
      "INSERT INTO @membership_terms(membership_id,period,monthly_fee_minor,actor) VALUES(?,?,?,?)",
      i.id,
      i.period,
      i.fee,
      c.userId,
    ),
  ]);
}
