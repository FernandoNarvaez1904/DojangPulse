import { Temporal } from "@js-temporal/polyfill";
import {
  type Context,
  type Row,
  fail,
  guard,
  linked,
  isAdmin,
  one,
  person,
  rows,
  settings,
  stmt,
  write,
  z,
} from "./core";
import { assigned } from "./academic";

export const metric = z.enum([
  "attendancePercent",
  "classes",
  "minutes",
  "level",
  "repetitions",
  "passedExams",
  "manual",
]);
export const windowUnit = z.enum(["days", "months", "cycles"]);
type Rule = Awaited<ReturnType<typeof activeRule>>;
type Period = { start: string; end: string };
const date = Temporal.PlainDate.from;
const plusOne = (d: string) => date(d).add({ days: 1 }).toString();
const midnight = (d: string, zone: string) =>
  date(d).toZonedDateTime(zone).epochMilliseconds;

export async function activeRule(c: Context, id: string) {
  const r = await one(
    c,
    "SELECT * FROM @milestone WHERE public_id=? AND archived_at IS NULL",
    id,
  );
  return {
    id,
    metric: metric.parse(r.metric),
    window: windowUnit.parse(r.window),
    length: Number(r.length),
    target: Number(r.target),
    requirementId: r.requirement_id ? Number(r.requirement_id) : null,
    startsOn: String(r.starts_on),
    repeatable: Boolean(r.repeatable),
    processed: r.processed_through ? String(r.processed_through) : null,
  };
}

export async function milestoneStudent(c: Context, code: string) {
  if (c.roles.includes("coach") && !isAdmin(c)) {
    const p = await person(c, code);
    await assigned(c, p);
    return p;
  }
  return linked(c, code);
}

// End dates are inclusive. Always advance from the original anchor, never a clamped month end.
export async function periodFor(
  c: Context,
  r: Rule,
  reference: string,
): Promise<Period> {
  const anchor = date(r.startsOn);
  if (r.window !== "cycles") {
    const elapsed = anchor.until(date(reference), { largestUnit: r.window });
    const n = Math.max(0, Math.floor(elapsed[r.window] / r.length));
    const boundary = (index: number) =>
      anchor.add({ [r.window]: r.length * index });
    const slot =
      Temporal.PlainDate.compare(boundary(n + 1), date(reference)) <= 0
        ? n + 1
        : n;
    return {
      start: boundary(slot).toString(),
      end: boundary(slot + 1)
        .subtract({ days: 1 })
        .toString(),
    };
  }
  const calendar = await rows(
    c,
    `SELECT e.date,s.first_date,s.interval_months,
    lag(e.date) OVER (PARTITION BY e.series_id ORDER BY e.cycle) previous
    FROM @examination e JOIN @exam_series s ON e.series_id=s.public_id
    WHERE e.state<>'cancelled' ORDER BY e.date`,
  );
  let start = "",
    count = 0;
  for (const event of calendar) {
    const firstExam = date(String(event.first_date));
    const inferred = firstExam.subtract({
      months: Number(event.interval_months),
    });
    const prior =
      firstExam.day === firstExam.daysInMonth
        ? inferred.with({ day: inferred.daysInMonth })
        : inferred;
    const previous = event.previous ? String(event.previous) : prior.toString();
    const first = plusOne(previous);
    if (first < r.startsOn) continue;
    if (!count || !event.previous) {
      start = first;
      count = 0;
    }
    if (++count === r.length) {
      const end = String(event.date);
      if (end >= reference) return { start, end };
      count = 0;
    }
  }
  return fail("NOT_FOUND");
}

export async function completedPeriod(c: Context, r: Rule, end: string) {
  const zone = (await settings(c)).timezone;
  const period = await periodFor(c, r, end);
  if (period.end !== end || end >= Temporal.Now.plainDateISO(zone).toString())
    fail("BAD_REQUEST");
  return { period, zone };
}

function metricSql(r: Rule) {
  switch (r.metric) {
    case "attendancePercent":
    case "minutes":
    case "classes": {
      const present = "CASE WHEN a.status='present' THEN 1 ELSE 0 END";
      const value =
        r.metric === "attendancePercent"
          ? "100*sum(" + present + ")/count(*)"
          : r.metric === "minutes"
            ? "sum((" + present + ")*(s.end_time-s.start_time))/60000"
            : "sum(" + present + ")";
      return `SELECT ${value} FROM @class_roster roster JOIN @classSession s ON s.id=roster.session_id
       LEFT JOIN @attendance a ON a.session_id=s.id AND a.person_id=p.id
       WHERE roster.person_id=p.id AND s.state='completed' AND s.archived_at IS NULL
       AND coalesce(a.status,'absent')<>'excused' AND s.start_time>=bounds.start AND s.start_time<bounds.finish`;
    }
    case "level":
    case "repetitions":
      return `SELECT max(level) FROM @progress_history h WHERE h.person_id=p.id AND h.requirement_id=bounds.requirement
        AND recorded_at>=bounds.start AND recorded_at<bounds.finish`;
    case "passedExams":
      return `SELECT count(*) FROM @rankPromotion h LEFT JOIN @exam_candidate a ON a.promotion_id=h.id
        LEFT JOIN @examination e ON e.public_id=a.exam_id
        WHERE h.studentId=p.id AND h.success=1 AND NOT EXISTS(SELECT 1 FROM @promotion_correction WHERE promotion_id=h.id)
        AND (e.date BETWEEN bounds.first AND bounds.last OR (e.date IS NULL AND h.recorded_at>=bounds.start AND h.recorded_at<bounds.finish))`;
    case "manual":
      return "SELECT 1";
  }
}

function measurement(r: Rule, period: Period, zone: string, p: number | null) {
  return {
    sql: `WITH bounds(start,finish,joined,requirement,first,last) AS (VALUES(?,?,?,?,?,?))
      SELECT p.id, p.created_at<bounds.joined AS whole_period,coalesce((${metricSql(r)}),0) value
      FROM @persons p CROSS JOIN bounds WHERE p.archived_at IS NULL AND p.isCoach=0 AND (? IS NULL OR p.id=?)`,
    args: [
      midnight(period.start, zone),
      midnight(plusOne(period.end), zone),
      midnight(plusOne(period.start), zone),
      r.requirementId,
      period.start,
      period.end,
      p,
      p,
    ],
  };
}
export async function progressFor(
  c: Context,
  r: Rule,
  p: number,
  reference?: string,
) {
  const zone = (await settings(c)).timezone,
    today = Temporal.Now.plainDateISO(zone).toString();
  const period = await periodFor(c, r, reference ?? today);
  const query = measurement(r, period, zone, p);
  const result = await one(c, query.sql, ...query.args);
  const badge = await stmt(
    c,
    `SELECT public_id,period_end FROM @badge b WHERE b.milestone_id=? AND b.student_id=? AND b.scope=?
    AND NOT EXISTS(SELECT 1 FROM @badge_revocation WHERE badge_id=b.public_id)`,
    r.id,
    p,
    r.repeatable ? period.end : "once",
  ).first<Row>();
  const full = !!result.whole_period,
    closed = period.end < today;
  const value =
    r.metric === "manual"
      ? Number(badge?.period_end === period.end)
      : Number(result.value);
  return {
    periodStart: period.start,
    periodEnd: period.end,
    fullPeriod: full,
    closed,
    value,
    target: r.target,
    remaining: Math.max(0, r.target - value),
    met: full && closed && value >= r.target,
    badgeId: badge?.public_id ?? null,
  };
}

export async function issueBadges(
  c: Context,
  r: Rule,
  period: Period,
  zone: string,
  manual?: { person: number; reason: string },
  advance = false,
) {
  if ((r.metric === "manual") !== !!manual) fail("BAD_REQUEST");
  const query = measurement(r, period, zone, manual?.person ?? null);
  // Evaluate and issue in one statement so concurrent attendance edits cannot race a read.
  const result = await write(
    c,
    manual ? "milestones.award" : "milestones.evaluate",
    r.id,
    [
      guard(
        c,
        "EXISTS(SELECT 1 FROM @milestone WHERE public_id=? AND archived_at IS NULL)",
        r.id,
      ),
      ...(advance
        ? [
            stmt(
              c,
              "UPDATE @milestone SET processed_through=? WHERE public_id=? AND processed_through IS ?",
              period.end,
              r.id,
              r.processed,
            ),
            guard(c),
          ]
        : []),
      stmt(
        c,
        `INSERT INTO @badge(public_id,milestone_id,student_id,period_start,period_end,scope,value,actor)
      SELECT lower(hex(randomblob(16))),?,scores.id,?,?,?,scores.value,? FROM (${query.sql}) scores WHERE scores.whole_period AND scores.value>=?
      ON CONFLICT(milestone_id,student_id,scope) DO NOTHING`,
        r.id,
        period.start,
        period.end,
        r.repeatable ? period.end : "once",
        c.userId,
        ...query.args,
        r.target,
      ),
      stmt(c, "SELECT changes() AS count"),
    ],
    manual?.reason,
  );
  return { count: Number(result[0]!.count) };
}

export async function evaluateDue(c: Context, id: string) {
  if (
    !(await stmt(
      c,
      "SELECT 1 FROM @milestone WHERE public_id=? AND archived_at IS NULL AND metric<>'manual'",
      id,
    ).first())
  )
    return;
  const zone = (await settings(c)).timezone,
    today = Temporal.Now.plainDateISO(zone).toString();
  for (let n = 0; n < 12; n++) {
    const rule = await activeRule(c, id);
    let period: Period;
    try {
      period = await periodFor(
        c,
        rule,
        rule.processed ? plusOne(rule.processed) : rule.startsOn,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "NOT_FOUND"
      )
        return;
      throw error;
    }
    if (period.end >= today) return;
    await issueBadges(c, rule, period, zone, undefined, true);
  }
}
