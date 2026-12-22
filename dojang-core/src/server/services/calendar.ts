import { Temporal } from "@js-temporal/polyfill";
import { type Context, one, rows, stmt, ulid, write } from "./core";
export async function expand(c: Context, scheduleId: number) {
  const s = await one(c, "SELECT * FROM @schedule WHERE id=?", scheduleId);
  if (s.archived_at) return;
  const timezone = String(s.timezone);
  const today = Temporal.Now.plainDateISO(timezone);
  for (let offset = 0; offset < 30; offset++) {
    const date = today.add({ days: offset });
    if (
      date.dayOfWeek !== s.weekday ||
      date.toString() < String(s.starts_on) ||
      (s.ends_on && date.toString() > s.ends_on)
    )
      continue;
    const minute = Number(s.start_minute);
    const start = date.toZonedDateTime({
      timeZone: timezone,
      plainTime: { hour: Math.floor(minute / 60), minute: minute % 60 },
    }).epochMilliseconds;
    if (
      (
        await rows(
          c,
          "SELECT 1 FROM @classSession WHERE schedule_id=? AND (start_time=? OR id IN(SELECT session_id FROM @schedule_exception WHERE original_start=?))",
          scheduleId,
          start,
          start,
        )
      ).length
    )
      continue;
    const key = ulid();
    await write(c, "schedule.generate", key, [
      stmt(
        c,
        `INSERT INTO @classSession(public_id,schedule_id,start_time,end_time,coach_id)
 SELECT ?,id,?,?,coach_id FROM @schedule WHERE id=? AND archived_at IS NULL AND NOT EXISTS(SELECT 1 FROM @classSession WHERE schedule_id=? AND (start_time=? OR id IN(SELECT session_id FROM @schedule_exception WHERE original_start=?)))`,
        key,
        start,
        start + Number(s.duration_minutes) * 60000,
        scheduleId,
        scheduleId,
        start,
        start,
      ),
      stmt(
        c,
        "INSERT INTO @classSessionGroup(session_id,group_id) SELECT id,? FROM @classSession WHERE public_id=?",
        Number(s.group_id),
        key,
      ),
    ]);
  }
}
