import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  amount,
  stmt,
  guard,
  write,
  fail,
  settings,
} from "../../../core";
import { Temporal } from "@js-temporal/polyfill";
export const membershipsUpdateTermsInput = z.strictObject({
  revision: z.number().int().positive(),
  id: publicId,
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  fee: amount,
});
export async function membershipsUpdateTerms(
  c: Context,
  input: z.output<typeof membershipsUpdateTermsInput>,
) {
  allow(c, "staff");
  const i = { ...input, id: await resolveId(c, "membership", input.id) };

  const s = await settings(c);
  if (i.period <= Temporal.Now.plainDateISO(s.timezone).toString().slice(0, 7))
    fail("BAD_REQUEST");
  return write(c, "memberships.updateTerms", input.id, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @membership WHERE public_id=? AND revision=?)",
      input.id,
      i.revision,
    ),
    guard(
      c,
      "NOT EXISTS(SELECT 1 FROM @fee WHERE membership_id=? AND source='monthly' AND period>=?)",
      i.id,
      i.period,
    ),
    stmt(c, "UPDATE @membership SET revision=revision+1 WHERE id=?", i.id),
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
