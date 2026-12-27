import { permitted, permissionsFor } from "../api/policy";
import { Temporal } from "@js-temporal/polyfill";
import { type Context, settings, rows, z, student } from "./core";
import { range, dates, order } from "./browse";
export const billingFilters = {
  ...range,
  overdueOnly: z.boolean().default(false),
};
export async function billingClock(c: Context) {
  const config = await settings(c);
  const today = Temporal.Now.plainDateISO(config.timezone);
  return {
    config,
    today,
    cutoff: today.subtract({ days: config.graceDays }).toString(),
  };
}
const statement = z.strictObject({
  ...billingFilters,
  studentId: student.optional(),
});
export async function balances(
  c: Context,
  i: z.output<typeof statement>,
  personId: number | null,
) {
  const { cutoff } = await billingClock(c);
  const sort = order(i.sort);
  const showName =
    personId === null &&
    permitted(c.roles, "students.list", await permissionsFor(c));
  return rows(
    c,
    `SELECT b.*,r.student_id,m.currency,CASE WHEN ? THEN (SELECT firstName||' '||lastName FROM @persons WHERE id=m.person_id) END studentName,(b.outstanding>0 AND b.due_on<?) overdue
 FROM @balance b JOIN @membership m ON m.id=b.membership_id JOIN @registration r ON r.person_id=m.person_id
 WHERE (? IS NULL AND b.outstanding>0 OR m.person_id=?) AND b.due_on BETWEEN ? AND ?
 AND (?=0 OR (b.outstanding>0 AND b.due_on<?))
 ORDER BY b.due_on ${sort},b.id ${sort} LIMIT ? OFFSET ?`,
    Number(showName),
    cutoff,
    personId,
    personId,
    ...dates(i),
    Number(i.overdueOnly),
    cutoff,
    i.limit + 1,
    c.position ?? 0,
  );
}
