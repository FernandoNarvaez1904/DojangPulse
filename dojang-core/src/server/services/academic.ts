import { Temporal } from "@js-temporal/polyfill";
import { type Context, one, rows, settings, fail, guard, stmt } from "./core";
const reached =
  "SELECT count(DISTINCT date) FROM @examination WHERE series_id IS NOT NULL AND state<>'cancelled' AND date>? AND date<=?";
const minimum =
  "SELECT minimum_cycles FROM @exam_rule WHERE from_rank=? AND to_rank=?";

const attendanceWindow = `SELECT count(*) total, count(CASE WHEN a.status='present' THEN 1 END) attended
 FROM @class_roster roster JOIN @classSession s ON s.id=roster.session_id
 LEFT JOIN @attendance a ON a.session_id=s.id AND a.person_id=roster.person_id
 WHERE roster.person_id=? AND s.state='completed' AND s.archived_at IS NULL
 AND coalesce(a.status,'absent')<>'excused' AND s.start_time>=? AND s.end_time<?`;
const lastFailure = `SELECT max(e.date) FROM @exam_candidate a JOIN @examination e ON e.public_id=a.exam_id
 JOIN @rankPromotion h ON h.id=a.promotion_id
 WHERE a.student_id=? AND a.from_rank=? AND h.success=0
 AND NOT EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=h.id)`;
export async function eligibility(
  c: Context,
  p: number,
  to: number,
  examDate?: string,
) {
  const data = await one(
    c,
    `SELECT p.currentRank,
coalesce((SELECT max(h.recorded_at) FROM @rankPromotion h WHERE h.studentId=p.id AND h.success=1 AND NOT EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=h.id) AND h.toRank=p.currentRank),p.created_at) since
FROM @persons p WHERE p.id=?`,
    p,
  );
  if (
    !(await stmt(
      c,
      "SELECT 1 FROM @rank_path WHERE source=? AND target=?",
      Number(data.currentRank),
      to,
    ).first())
  )
    fail();
  const time = (await settings(c)).timezone;
  const since = Temporal.Instant.fromEpochMilliseconds(Number(data.since))
    .toZonedDateTimeISO(time)
    .toPlainDate();
  const today = examDate
    ? Temporal.PlainDate.from(examDate)
    : Temporal.Now.plainDateISO(time);
  if (Temporal.PlainDate.compare(today, since) < 0) fail();
  const cycleInfo = await one(
    c,
    `SELECT coalesce((${minimum}),0) minimum,(${reached}) reached,
    (SELECT min(date) FROM @examination WHERE series_id IS NOT NULL AND state='scheduled' AND date>?) upcoming,
    (SELECT min(e.date) FROM @examination e WHERE e.state='scheduled' AND e.date>=?
      AND (e.series_id IS NOT NULL OR EXISTS(SELECT 1 FROM @exam_candidate a WHERE a.exam_id=e.public_id AND a.student_id=? AND a.to_rank=? AND a.promotion_id IS NULL))) nextExam`,
    Number(data.currentRank),
    to,
    since.toString(),
    today.toString(),
    today.toString(),
    today.toString(),
    p,
    to,
  );
  const minimumCycles = Number(cycleInfo.minimum),
    cyclesReached = Number(cycleInfo.reached);
  const until = today.add({ days: 1 }).toZonedDateTime(time).epochMilliseconds;
  const failed = await one(
    c,
    `SELECT (${lastFailure}) last`,
    p,
    Number(data.currentRank),
  );
  const start =
    failed.last && String(failed.last) > since.toString()
      ? Temporal.PlainDate.from(String(failed.last))
      : since;
  const readyOn = start.add({ months: 4 }).toString();
  const windowStart = Math.max(
    Number(data.since),
    today.subtract({ months: 4 }).add({ days: 1 }).toZonedDateTime(time)
      .epochMilliseconds,
  );
  const attendance = await one(c, attendanceWindow, p, windowStart, until);
  const total = Number(attendance.total),
    attended = Number(attendance.attended);
  const attendancePercent = total ? Math.floor((100 * attended) / total) : null;
  const totals = await one(
    c,
    `SELECT count(*) classes,coalesce(sum(s.end_time-s.start_time),0) duration FROM @attendance a JOIN @classSession s ON s.id=a.session_id WHERE a.person_id=? AND a.status='present' AND s.state='completed' AND s.start_time>=? AND s.end_time<?`,
    p,
    Number(data.since),
    until,
  );
  const requirements = (
    await rows(
      c,
      `SELECT r.id,r.public_id,r.name,r.levelNeeded,r.unit,coalesce(
      (SELECT h.level FROM @progress_history h WHERE h.requirement_id=r.id AND h.person_id=? AND h.recorded_at<? ORDER BY h.recorded_at DESC,h.id DESC LIMIT 1),
      CASE WHEN NOT EXISTS(SELECT 1 FROM @progress_history h WHERE h.requirement_id=r.id AND h.person_id=?) THEN rp.level END
      ) level FROM @rankRequirement r LEFT JOIN @rankRequirementPerson rp ON rp.requirement_id=r.id AND rp.person_id=? WHERE r.rankId=? AND r.archived_at IS NULL`,
      p,
      until,
      p,
      p,
      to,
    )
  ).map((row) => {
    const value =
      row.unit === "classes"
        ? Number(totals.classes)
        : row.unit === "minutes"
          ? Math.floor(Number(totals.duration) / 60000)
          : row.unit === "days"
            ? since.until(today).days
            : row.unit === "months"
              ? since.until(today, { largestUnit: "month" }).months
              : Number(row.level);
    return {
      ...row,
      level: Number(row.level),
      evaluated:
        row.level !== null ||
        !["level", "repetitions"].includes(String(row.unit)),
      public_id: row.public_id,
      unit: row.unit,
      value,
      met: value >= Number(row.levelNeeded),
    };
  });
  return {
    from: data.currentRank,
    to,
    cycleStart: start.toString(),
    readyOn,
    attendancePercent,
    attended,
    total,
    windowStart,
    until,
    person: p,
    lastFailure: failed.last ?? null,
    eligible:
      today.toString() >= readyOn &&
      attendancePercent !== null &&
      attendancePercent >= 80 &&
      cyclesReached >= minimumCycles &&
      requirements.every((r) => r.met),
    minimumCycles,
    cyclesReached,
    cyclesRemaining: Math.max(0, minimumCycles - cyclesReached),
    nextCycleDate: cycleInfo.upcoming,
    nextExamDate: cycleInfo.nextExam,
    sinceDate: since.toString(),
    asOf: today.toString(),
    requirements,
  };
}

// Recheck the transition and the live cycle rule inside the same D1 batch as the promotion.
export function promotionGuard(
  c: Context,
  from: number,
  to: number,
  passed: boolean,
  evaluation: Awaited<ReturnType<typeof eligibility>>,
) {
  return guard(
    c,
    `EXISTS(SELECT 1 FROM @rank_path WHERE source=? AND target=?)
   AND (?=0 OR (coalesce((${minimum}),0)<=(${reached})
   AND (${lastFailure}) IS ?
   AND EXISTS(SELECT 1 FROM (${attendanceWindow}) WHERE total>0 AND attended*5>=total*4)
   AND (SELECT count(*) FROM @rankRequirement WHERE rankId=? AND archived_at IS NULL)=?
   AND NOT EXISTS(
     SELECT 1 FROM @rankRequirement r
     LEFT JOIN json_each(?) j ON j.value->>'$.id'=r.id
     WHERE r.rankId=? AND r.archived_at IS NULL AND
      (j.value IS NULL OR r.levelNeeded<>(j.value->>'$.levelNeeded') OR r.unit<>(j.value->>'$.unit')
       OR (r.unit IN ('level','repetitions') AND coalesce(
         (SELECT level FROM @progress_history h WHERE h.person_id=? AND h.requirement_id=r.id AND recorded_at<? ORDER BY recorded_at DESC,id DESC LIMIT 1),
         CASE WHEN NOT EXISTS(SELECT 1 FROM @progress_history h WHERE h.person_id=? AND h.requirement_id=r.id)
         THEN (SELECT level FROM @rankRequirementPerson WHERE person_id=? AND requirement_id=r.id) END,0)<r.levelNeeded)))
   ))`,
    from,
    to,
    Number(passed),
    from,
    to,
    evaluation.sinceDate,
    evaluation.asOf,
    evaluation.person,
    from,
    evaluation.lastFailure,
    evaluation.person,
    evaluation.windowStart,
    evaluation.until,
    to,
    evaluation.requirements.length,
    JSON.stringify(evaluation.requirements),
    to,
    evaluation.person,
    evaluation.until,
    evaluation.person,
    evaluation.person,
  );
}

// Only the dates required for a pass are locked. A correction releases them.
export function creditCycles(
  c: Context,
  promotionId: string,
  evaluation: Awaited<ReturnType<typeof eligibility>>,
) {
  return stmt(
    c,
    `INSERT INTO @exam_credit(promotion_id,exam_id)
    SELECT h.id,e.public_id FROM @rankPromotion h JOIN @exam_rule r ON r.from_rank=h.fromRank AND r.to_rank=h.toRank
    JOIN @examination e ON e.series_id IS NOT NULL AND e.state<>'cancelled' AND e.date>? AND e.date<=?
    WHERE h.public_id=? AND h.success=1
    ORDER BY e.date LIMIT coalesce((SELECT r.minimum_cycles FROM @rankPromotion h JOIN @exam_rule r
    ON r.from_rank=h.fromRank AND r.to_rank=h.toRank WHERE h.public_id=?),0)`,
    evaluation.sinceDate,
    evaluation.asOf,
    promotionId,
    promotionId,
  );
}
