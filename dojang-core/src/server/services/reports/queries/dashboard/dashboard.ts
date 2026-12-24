import { type Context, z, allow, one, rows } from "../../../core";
import { billingClock } from "../../../balances";
import { Temporal } from "@js-temporal/polyfill";
export const reportsDashboardInput = z.strictObject({
  period: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
});
export async function reportsDashboard(
  c: Context,
  i: z.output<typeof reportsDashboardInput>,
) {
  allow(c, "staff");

  const { today, config, cutoff } = await billingClock(c);
  const period = i.period ?? today.toString().slice(0, 7);
  const start = Temporal.PlainDate.from(period + "-01");
  const first = start.toZonedDateTime(config.timezone).epochMilliseconds,
    end = start
      .add({ months: 1 })
      .toZonedDateTime(config.timezone).epochMilliseconds;
  const summary = await one(
    c,
    "SELECT (SELECT count(*) FROM @persons WHERE archived_at IS NULL AND isCoach=0) activeStudents,(SELECT count(*) FROM @classSession WHERE state='scheduled' AND archived_at IS NULL AND start_time>=?) upcomingClasses",
    Date.now(),
  );
  const balances = await rows(
    c,
    `WITH cash AS (
 SELECT fee_id,amount_minor amount FROM @payment WHERE recorded_at>=? AND recorded_at<?
 UNION ALL SELECT p.fee_id,-v.amount FROM @payment_reversal v JOIN @payment p ON p.id=v.payment_id WHERE v.recorded_at>=? AND v.recorded_at<?),
 net AS (SELECT fee_id,sum(amount) total FROM cash GROUP BY fee_id),
 currencies AS (SELECT currency FROM @membership UNION SELECT ?)
 SELECT c.currency,coalesce(sum(b.outstanding),0) outstanding,coalesce(sum(CASE WHEN b.due_on<? AND b.outstanding>0 THEN b.outstanding ELSE 0 END),0) overdueMinor,coalesce(sum(net.total),0) revenueMinor
 FROM currencies c LEFT JOIN @membership m ON m.currency=c.currency LEFT JOIN @balance b ON b.membership_id=m.id LEFT JOIN net ON net.fee_id=b.id GROUP BY c.currency ORDER BY c.currency`,
    first,
    end,
    first,
    end,
    config.currency,
    cutoff,
  );
  return { ...summary, period, balances };
}
