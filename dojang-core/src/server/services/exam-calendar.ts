import { Temporal } from "@js-temporal/polyfill";
import {
  type Context,
  type Row,
  fail,
  guard,
  one,
  settings,
  stmt,
  ulid,
  write,
  z,
} from "./core";

export const examDate = z.iso
  .date()
  .refine((d) => d >= "0001-01-01" && d <= "9995-12-31");
export const revision = z.number().int().positive();

export async function schoolToday(c: Context) {
  return Temporal.Now.plainDateISO((await settings(c)).timezone).toString();
}

// Calculate from the original date every time, so Jan 31 -> Feb 28 -> Mar 31.
export function cycleDate(firstDate: string, months: number, cycle: number) {
  return Temporal.PlainDate.from(firstDate)
    .add({ months: (cycle - 1) * months })
    .toString();
}

type Plan = {
  id: string;
  firstDate: string;
  intervalMonths: number;
  endDate?: string;
  revision: number;
};

export function upcoming(plan: Plan, today: string, last = 0) {
  const through = Temporal.PlainDate.from(
    today > plan.firstDate ? today : plan.firstDate,
  )
    .add({ months: 36 })
    .toString();
  const dates = [];
  for (let cycle = last + 1; cycle <= last + 60; cycle++) {
    const date = cycleDate(plan.firstDate, plan.intervalMonths, cycle);
    if (date > through || (plan.endDate && date > plan.endDate)) break;
    dates.push({ id: ulid(), date, cycle });
  }
  return dates;
}

export function generateCycles(
  c: Context,
  plan: Plan,
  dates: ReturnType<typeof upcoming>,
) {
  return stmt(
    c,
    `INSERT INTO @examination(public_id,name,series_id,cycle,date,fee_minor,rubric)
  SELECT json_extract(j.value,'$.id'),s.name,s.public_id,json_extract(j.value,'$.cycle'),json_extract(j.value,'$.date'),s.fee_minor,s.rubric
  FROM @exam_series s,json_each(?) j WHERE s.public_id=? AND s.revision=?
  AND (s.end_date IS NULL OR json_extract(j.value,'$.date')<=s.end_date)
  ON CONFLICT(series_id,cycle) DO NOTHING`,
    JSON.stringify(dates),
    plan.id,
    plan.revision,
  );
}

export async function extendCalendar(c: Context, id: string) {
  const series = await one(
    c,
    `SELECT s.*,coalesce((SELECT max(cycle) FROM @examination WHERE series_id=s.public_id),0) last
    FROM @exam_series s WHERE public_id=?`,
    id,
  );
  const plan = {
    id,
    firstDate: String(series.first_date),
    intervalMonths: Number(series.interval_months),
    endDate: series.end_date ? String(series.end_date) : undefined,
    revision: Number(series.revision),
  };
  const dates = upcoming(plan, await schoolToday(c), Number(series.last));
  if (dates.length)
    await write(c, "examinations.extend", id, [generateCycles(c, plan, dates)]);
}

export const noResults =
  "NOT EXISTS(SELECT 1 FROM @exam_candidate candidate WHERE candidate.exam_id=e.public_id AND candidate.promotion_id IS NOT NULL)";
export function openExam(c: Context, examId: string) {
  return guard(
    c,
    "EXISTS(SELECT 1 FROM @examination WHERE public_id=? AND state='scheduled')",
    examId,
  );
}
export function validateMove(s: Row, date: string) {
  if (!s.series_id) return;
  const cycle = Number(s.cycle),
    months = Number(s.interval_months),
    anchor = String(s.first_date);
  if (
    (cycle > 1 && date <= cycleDate(anchor, months, cycle - 1)) ||
    date >= cycleDate(anchor, months, cycle + 1) ||
    (s.end_date && date > s.end_date) ||
    date < anchor
  )
    fail("BAD_REQUEST");
}
