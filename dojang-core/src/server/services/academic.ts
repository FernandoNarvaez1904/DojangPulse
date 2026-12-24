import { Temporal } from "@js-temporal/polyfill";
import {
  type Context,
  one,
  rows,
  settings,
  office,
  fail,
  guard,
  stmt,
} from "./core";
export async function assigned(c: Context, p: number, coachOnly = false) {
  if (c.roles.includes("admin") || (!coachOnly && office(c))) return;
  if (!c.roles.includes("coach")) fail("FORBIDDEN");
  await one(
    c,
    `SELECT 1 FROM @persons coach JOIN @classSession s ON
(s.coach_id=coach.id OR EXISTS(SELECT 1 FROM @classInstructor ci WHERE ci.session_id=s.id AND ci.coach_id=coach.id))
JOIN @classSessionGroup sg ON sg.session_id=s.id JOIN @personGroup pg ON pg.groupId=sg.group_id
WHERE coach.user_id=? AND coach.isCoach=1 AND coach.archived_at IS NULL AND pg.personId=? AND pg.removed_at IS NULL AND s.state IN ('scheduled','active')`,
    c.userId,
    p,
  );
}
const reached =
  "SELECT count(DISTINCT date) FROM @examination WHERE series_id IS NOT NULL AND state<>'cancelled' AND date>? AND date<=?";
const minimum =
  "SELECT minimum_cycles FROM @exam_rule WHERE from_rank=? AND to_rank=?";

export async function eligibility(
  c: Context,
  p: number,
  to: number,
  examDate?: string,
) {
  const data = await one(
    c,
    `SELECT p.currentRank,r.nextRankId,
coalesce((SELECT max(h.recorded_at) FROM @rankPromotion h WHERE h.studentId=p.id AND h.success=1 AND NOT EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=h.id) AND h.toRank=p.currentRank),p.created_at) since
FROM @persons p JOIN @ranks r ON r.id=p.currentRank WHERE p.id=?`,
    p,
  );
  const target = await one(
    c,
    "SELECT prevRankId FROM @ranks WHERE id=? AND archived_at IS NULL",
    to,
  );
  if (
    data.currentRank === to ||
    (data.nextRankId && data.nextRankId !== to) ||
    (target.prevRankId && target.prevRankId !== data.currentRank)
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
    (SELECT min(date) FROM @examination WHERE series_id IS NOT NULL AND state='scheduled' AND date>?) upcoming`,
    Number(data.currentRank),
    to,
    since.toString(),
    today.toString(),
    today.toString(),
  );
  const minimumCycles = Number(cycleInfo.minimum),
    cyclesReached = Number(cycleInfo.reached);
  const until = today.add({ days: 1 }).toZonedDateTime(time).epochMilliseconds;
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
      CASE WHEN NOT EXISTS(SELECT 1 FROM @progress_history h WHERE h.requirement_id=r.id AND h.person_id=?) THEN rp.level END,0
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
    return { ...row, value, met: value >= Number(row.levelNeeded) };
  });
  return {
    from: data.currentRank,
    to,
    eligible:
      cyclesReached >= minimumCycles && requirements.every((r) => r.met),
    minimumCycles,
    cyclesReached,
    cyclesRemaining: Math.max(0, minimumCycles - cyclesReached),
    nextCycleDate: cycleInfo.upcoming,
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
    `EXISTS(SELECT 1 FROM @ranks a JOIN @ranks b ON a.id=? AND b.id=? WHERE a.archived_at IS NULL AND b.archived_at IS NULL
   AND (a.nextRankId IS NULL OR a.nextRankId=b.id) AND (b.prevRankId IS NULL OR b.prevRankId=a.id))
   AND (?=0 OR coalesce((${minimum}),0)<=(${reached}))`,
    from,
    to,
    Number(passed),
    from,
    to,
    evaluation.sinceDate,
    evaluation.asOf,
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
