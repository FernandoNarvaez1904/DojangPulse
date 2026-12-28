import {
  guard,
  write,
  rows,
  stmt,
  type Context,
} from "../../src/server/services/core";
import { freezeRoster } from "../../src/server/services/roster";

// Never reconstruct attendance for historical classes that never started.
export async function advanceClasses(c: Context, now: number) {
  const due = await rows(
    c,
    `SELECT id,state,revision FROM @classSession WHERE archived_at IS NULL AND
 ((state='scheduled' AND start_time<=? AND end_time>?) OR (state='active' AND end_time<=?))
 ORDER BY CASE state WHEN 'scheduled' THEN 0 ELSE 1 END,end_time,id LIMIT 20`,
    now + 300000,
    now,
    now,
  );
  for (const session of due) {
    const id = Number(session.id),
      start = session.state === "scheduled";
    try {
      await write(
        c,
        start ? "classes.start" : "attendance.finalize",
        String(id),
        [
          stmt(
            c,
            `UPDATE @classSession SET state=?,revision=revision+1 WHERE id=? AND state=? AND revision=? AND archived_at IS NULL
AND ((state='scheduled' AND start_time<=? AND end_time>?) OR (state='active' AND end_time<=?))`,
            start ? "active" : "completed",
            id,
            String(session.state),
            Number(session.revision),
            now + 300000,
            now,
            now,
          ),
          guard(c),
          ...(start
            ? freezeRoster(c, id)
            : [
                stmt(
                  c,
                  `INSERT INTO @attendance(session_id,person_id,status,recorded_by)
 SELECT cr.session_id,cr.person_id,'absent','system' FROM @class_roster cr WHERE cr.session_id=?
 AND NOT EXISTS(SELECT 1 FROM @absence_request q WHERE q.session_id=cr.session_id AND q.person_id=cr.person_id AND q.decision IS NULL)
 ON CONFLICT(session_id,person_id) DO NOTHING`,
                  id,
                ),
              ]),
        ],
      );
    } catch (error) {
      // A concurrent manual transition or reschedule supersedes this tick.
      if (
        await stmt(
          c,
          "SELECT 1 FROM @classSession WHERE id=? AND state=? AND revision=? AND archived_at IS NULL",
          id,
          String(session.state),
          Number(session.revision),
        ).first()
      )
        throw error;
    }
  }
}
