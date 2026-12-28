import { evaluateDue } from "../../src/server/services/milestone";
import { notifyExam } from "../../src/server/services/exam-notice";
import { extendCalendar } from "../../src/server/services/exam-calendar";
import type {
  D1Database,
  MessageBatch,
  SendEmail,
} from "@cloudflare/workers-types";
import { background } from "../shared";
import { stmt, digest } from "../../src/server/services/core";
import { expand } from "../../src/server/services/calendar";
import { inviteToken } from "../../src/server/services/invitations";
interface Env {
  DB: D1Database;
  EMAIL: SendEmail;
  FROM: string;
  INVITATION_SECRET: string;
  BETTER_AUTH_URL: string;
}
export async function execute(env: Env, key: string) {
  const c = background(env.DB);
  const job = await stmt(
    c,
    "SELECT * FROM @outbox_event WHERE id=? AND completed_at IS NULL",
    key,
  ).first<{ kind: string; payload: string }>();
  if (!job) return;
  const { id } = JSON.parse(job.payload);
  switch (job.kind) {
    case "exam.notify":
      await notifyExam(c, JSON.parse(job.payload), (to, text) =>
        env.EMAIL.send({
          from: env.FROM,
          to,
          subject: "Exámenes · Ji Do Kwan",
          text: text + "\n\n" + env.BETTER_AUTH_URL,
        }),
      );
      break;
    case "milestone.evaluate":
      await evaluateDue(c, id);
      break;
    case "exam.extend":
      await extendCalendar(c, id);
      break;
    case "schedule":
      await expand(c, id);
      break;
    case "email.password-recovery": {
      const v = await stmt(
        c,
        "SELECT identifier,email FROM @verification v JOIN @user u ON u.id=v.value WHERE v.id=? AND identifier LIKE 'reset-password:%' AND expires_at>? AND coalesce(u.banned,0)=0",
        id,
        Date.now(),
      ).first<{ identifier: string; email: string }>();
      if (v)
        await env.EMAIL.send({
          from: env.FROM,
          to: v.email,
          subject: "Restablece tu contraseña de Ji Do Kwan",
          text:
            "Si no solicitaste cambiar tu contraseña, ignora este mensaje. " +
            "Para elegir una nueva contraseña, abre este enlace privado.\n\n" +
            env.BETTER_AUTH_URL +
            "/#reset=" +
            encodeURIComponent(v.identifier.slice(15)),
        });
      break;
    }
    case "email.invitation": {
      const inv = await stmt(
        c,
        "SELECT email,token_hash FROM @invitation WHERE id=? AND state='pending' AND expires>?",
        id,
        Date.now(),
      ).first<{ email: string; token_hash: string }>();
      if (!inv) break;
      const token = await inviteToken(env.INVITATION_SECRET, id);
      if (inv.token_hash === "bootstrap-" + id) {
        const res = await stmt(
          c,
          "UPDATE @invitation SET token_hash=? WHERE id=? AND token_hash=? AND state='pending'",
          await digest(token),
          id,
          inv.token_hash,
        ).run();
        if (!res.meta.changes) return;
      } else if ((await digest(token)) !== inv.token_hash)
        throw new Error("Invitation secret mismatch");
      await env.EMAIL.send({
        from: env.FROM,
        to: inv.email,
        subject: "Invitación al portal de Ji Do Kwan",
        text:
          "Te invitamos al portal de Ji Do Kwan. Para activar tu cuenta, " +
          "abre este enlace privado y no lo compartas.\n\n" +
          env.BETTER_AUTH_URL +
          "/#invite=" +
          token,
      });
      break;
    }
    default:
      throw new Error("Unknown job");
  }
  await stmt(
    c,
    "UPDATE @outbox_event SET completed_at=? WHERE id=?",
    Date.now(),
    key,
  ).run();
}
export default {
  async queue(batch: MessageBatch<{ id: string }>, env: Env) {
    for (const m of batch.messages)
      try {
        await execute(env, m.body.id);
        m.ack();
      } catch {
        console.error({ id: m.body.id, event: "job-failed" });
        m.retry({ delaySeconds: Math.min(300, 5 * 2 ** m.attempts) });
      }
  },
};
