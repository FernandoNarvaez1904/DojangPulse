import { evaluateDue } from "../../src/server/services/milestone";
import { notifyExam } from "../../src/server/services/exam-notice";
import { extendCalendar } from "../../src/server/services/exam-calendar";
import type {
  D1Database,
  MessageBatch,
  R2Bucket,
  SendEmail,
} from "@cloudflare/workers-types";
import { PDFDocument } from "pdf-lib";
import { Temporal } from "@js-temporal/polyfill";
import { background } from "../shared";
import { settings, stmt, one, digest } from "../../src/server/services/core";
import { generate } from "../../src/server/services/finance";
import { expand } from "../../src/server/services/calendar";
import { inviteToken } from "../../src/server/services/invitations";
interface Env {
  DB: D1Database;
  PRIVATE_FILES: R2Bucket;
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
    case "membership": {
      const s = await settings(c);
      const today = Temporal.Now.plainDateISO(s.timezone);
      if (today.day >= Math.min(s.billingDay, today.daysInMonth))
        await generate(c, id, today.toString().slice(0, 7));
      break;
    }
    case "receipt.generate": {
      const row = await one(
        c,
        "SELECT id,snapshot FROM @receipt WHERE public_id=?",
        id,
      );
      const data = JSON.parse(String(row.snapshot));
      const pdf = await PDFDocument.create();
      const page = pdf.addPage();
      const money = (n: number) =>
        new Intl.NumberFormat("es", {
          style: "currency",
          currency: data.currency,
          minimumFractionDigits: data.precision,
          maximumFractionDigits: data.precision,
        }).format(n / 10 ** data.precision);
      const lines = [
        data.school,
        data.prefix + "-" + row.id,
        data.student,
        data.studentId,
        data.source?.startsWith("exam:")
          ? "Examen · " + data.period
          : data.period,
        new Date(data.time).toISOString(),
        data.method,
        "Pago " + money(data.amount),
        "Saldo " + money(data.balance),
      ];
      lines.forEach((s, n) =>
        page.drawText(String(s).replace(/[^\x20-\x7e\xa0-\xff]/g, " "), {
          x: 40,
          y: 760 - n * 32,
          size: 14,
          maxWidth: 490,
        }),
      );
      await env.PRIVATE_FILES.put("receipts/" + id + ".pdf", await pdf.save(), {
        httpMetadata: { contentType: "application/pdf" },
      });
      break;
    }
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
