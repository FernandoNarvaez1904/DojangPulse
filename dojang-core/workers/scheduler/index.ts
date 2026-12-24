import type {
  D1Database,
  Queue,
  ScheduledController,
} from "@cloudflare/workers-types";
import { background } from "../shared";
import { stmt, rows } from "../../src/server/services/core";
export default {
  async scheduled(
    event: ScheduledController,
    env: { DB: D1Database; JOBS: Queue<{ id: string }> },
  ) {
    const c = background(env.DB),
      now = event.scheduledTime;
    await stmt(c, "DELETE FROM @rate_limit WHERE expires<?", now).run();
    const hour = Math.floor(now / 3600000);
    await stmt(
      c,
      "UPDATE @invitation SET state='expired' WHERE state='pending' AND expires<=?",
      now,
    ).run();
    for (const table of ["schedule", "membership"]) {
      const condition =
        table === "schedule" ? "archived_at IS NULL" : "paused=0";
      await stmt(
        c,
        `INSERT OR IGNORE INTO @outbox_event(id,kind,payload,created_at) SELECT ?||id,?,json_object('id',id),? FROM @${table} WHERE ${condition}`,
        table + "-" + hour + "-",
        table,
        now,
      ).run();
    }
    if (Math.floor(now / 60000) % 15 === 0) {
      const stalled = await rows(
        c,
        "SELECT kind,count(*) total FROM @outbox_event WHERE completed_at IS NULL AND (attempts>=6 OR created_at<?) GROUP BY kind",
        now - 3600000,
      );
      for (const { kind, total } of stalled)
        console.error({ event: "job-backlog", kind, total });
    }
    const jobs = await rows(
      c,
      "SELECT id FROM @outbox_event WHERE completed_at IS NULL AND coalesce(lease_until,0)<? AND attempts<6 ORDER BY created_at LIMIT 50",
      now,
    );
    for (const job of jobs) {
      const id = String(job.id);
      const lease = await stmt(
        c,
        "UPDATE @outbox_event SET lease_until=?,attempts=attempts+1 WHERE id=? AND completed_at IS NULL AND coalesce(lease_until,0)<?",
        now + 900000,
        id,
        now,
      ).run();
      if (lease.meta.changes) await env.JOBS.send({ id });
    }
  },
};
