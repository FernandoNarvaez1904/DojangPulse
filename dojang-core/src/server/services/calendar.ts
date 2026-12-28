import { Temporal } from "@js-temporal/polyfill";
import { type Context, type Row, one, stmt, ulid, write } from "./core";
export function scheduleDays(s: Row) {
  // Monday is bit zero. Older single-day schedules have no mask.
  if (s.weekday_mask == null) return [Number(s.weekday)];
  return [1, 2, 3, 4, 5, 6, 7].filter(
    (day) => Number(s.weekday_mask) & (1 << (day - 1)),
  );
}
export async function expand(c: Context, scheduleId: number) {
  const s = await one(c, "SELECT * FROM @schedule WHERE id=?", scheduleId);
  if (s.archived_at) return;
  const timezone = String(s.timezone);
  const today = Temporal.Now.plainDateISO(timezone);
  const days = scheduleDays(s);
  const statements: ReturnType<typeof stmt>[] = [];
  for (let offset = 0; offset < 30; offset++) {
    const date = today.add({ days: offset });
    if (
      !days.includes(date.dayOfWeek) ||
      date.toString() < String(s.starts_on) ||
      (s.ends_on && date.toString() > s.ends_on)
    )
      continue;
    const minute = Number(s.start_minute);
    const start = date.toZonedDateTime({
      timeZone: timezone,
      plainTime: { hour: Math.floor(minute / 60), minute: minute % 60 },
    }).epochMilliseconds;
    const key = ulid();
    statements.push(
      stmt(
        c,
        `INSERT INTO @classSession(public_id,schedule_id,start_time,end_time)
 SELECT ?,id,?,? FROM @schedule WHERE id=? AND archived_at IS NULL AND NOT EXISTS(SELECT 1 FROM @classSession WHERE schedule_id=? AND (start_time=? OR id IN(SELECT session_id FROM @schedule_exception WHERE original_start=?)))`,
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
    );
  }
  if (statements.length)
    await write(c, "schedule.generate", String(s.public_id), statements);
}
