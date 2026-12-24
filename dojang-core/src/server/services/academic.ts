import { Temporal } from "@js-temporal/polyfill";
import { type Context, one, rows, settings, office, fail } from "./core";
export async function assigned(c: Context, p: number) {
  if (office(c)) return;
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
export async function eligibility(c: Context, p: number, to: number) {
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
  const today = Temporal.Now.plainDateISO(time);
  const totals = await one(
    c,
    `SELECT count(*) classes,coalesce(sum(s.end_time-s.start_time),0) duration FROM @attendance a JOIN @classSession s ON s.id=a.session_id WHERE a.person_id=? AND a.status='present' AND s.state='completed' AND s.start_time>=?`,
    p,
    Number(data.since),
  );
  const requirements = (
    await rows(
      c,
      `SELECT r.id,r.public_id,r.name,r.levelNeeded,r.unit,coalesce(rp.level,0) level FROM @rankRequirement r LEFT JOIN @rankRequirementPerson rp ON rp.requirement_id=r.id AND rp.person_id=? WHERE r.rankId=? AND r.archived_at IS NULL`,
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
    eligible: requirements.every((r) => r.met),
    requirements,
  };
}
