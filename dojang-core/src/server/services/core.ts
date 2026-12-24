import { Temporal } from "@js-temporal/polyfill";
import { ORPCError } from "@orpc/server";
import { ulid } from "ulid";
import { z } from "zod";
import type { Database } from "../db";
import type { RuntimeConfig } from "../../env";
export { ulid, z };
export const name = z.string().trim().min(1).max(200),
  id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  student = z.string().regex(/^JDK-[0-9A-HJKMNP-TV-Z]{8}$/),
  amount = z.number().int().positive().max(1e12);
export const page = {
  cursor: z.string().min(1).max(1024).optional(),
  limit: z.number().int().min(1).max(100).default(25),
};
export type Row = Record<string, string | number | null>;
export type Actor = { userId: string; roles: string[]; requestId: string };
export type Context = Actor & {
  position?: number;
  db: Database;
  config: RuntimeConfig;
};
export const office = (c: Actor) =>
  c.roles.some((r) => ["admin", "staff"].includes(r));
export function fail(
  code:
    | "CONFLICT"
    | "NOT_FOUND"
    | "FORBIDDEN"
    | "BAD_REQUEST"
    | "SERVICE_UNAVAILABLE" = "CONFLICT",
): never {
  throw new ORPCError(code);
}
export function allow(c: Actor, ...roles: string[]) {
  if (!c.roles.includes("admin") && !roles.some((r) => c.roles.includes(r)))
    fail("FORBIDDEN");
}
export function stmt(
  c: Context,
  sql: string,
  ...values: (string | number | null)[]
) {
  return c.db.$client
    .prepare(sql.replace(/@(\w+)/g, '"dojang-core_$1"'))
    .bind(...values);
}
export const rows = (
  c: Context,
  sql: string,
  ...args: (string | number | null)[]
) =>
  stmt(c, sql, ...args)
    .all<Row>()
    .then((r) => r.results);
export async function one(
  c: Context,
  sql: string,
  ...args: (string | number | null)[]
) {
  return (await stmt(c, sql, ...args).first<Row>()) ?? fail("NOT_FOUND");
}
export const guard = (
  c: Context,
  condition = "changes()=1",
  ...args: (string | number | null)[]
) =>
  stmt(
    c,
    "INSERT INTO @write_guard VALUES(CASE WHEN " +
      condition +
      " THEN 1 ELSE 0 END)",
    ...args,
  );
type Statement = ReturnType<typeof stmt>;
export function audit(
  c: Context,
  action: string,
  subject: string,
  reason: string | null = null,
  operation = ulid(),
) {
  return stmt(
    c,
    "INSERT INTO @audit_event(actor_id,action,record_id,operation_id,request_id,subject,reason) VALUES(?,?,0,?,?,?,?)",
    c.userId,
    action,
    operation,
    c.requestId,
    subject,
    reason,
  );
}
export async function write(
  c: Context,
  action: string,
  subject: string,
  statements: Statement[],
  reason: string | null = null,
) {
  const operation = ulid();
  const result = await c.db.$client.batch<Row>([
    stmt(
      c,
      "INSERT INTO @audit_context VALUES(1,?,?,?)",
      c.userId,
      c.requestId,
      operation,
    ),
    ...statements,
    audit(c, action, subject, reason, operation),
    stmt(c, "DELETE FROM @audit_context"),
    stmt(c, "DELETE FROM @write_guard"),
  ]);
  return result[statements.length]!.results;
}
export async function digest(value: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}
export const schoolInput = z.strictObject({
  name,
  timezone: name.refine((v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  }),
  locale: name,
  currency: z.string().regex(/^[A-Z]{3}$/),
  precision: z.number().int().min(0).max(4),
  billingDay: z.number().int().min(1).max(31),
  graceDays: z.number().int().min(0).max(90),
  firstMonth: z.enum(["full", "next", "prorated"]),
  receiptPrefix: id,
  adultAge: z.number().int().min(1).max(100),
  correctionHours: z.number().int().min(0).max(720),
  address: name,
  phone: name,
});
export async function settings(c: Context) {
  return schoolInput.parse(
    JSON.parse(
      String((await one(c, "SELECT config FROM @school_settings")).config),
    ),
  );
}
export async function person(c: Context, code: string) {
  return Number(
    (
      await one(
        c,
        "SELECT p.id FROM @persons p JOIN @registration r ON p.id=r.person_id WHERE student_id=? AND p.archived_at IS NULL",
        code,
      )
    ).id,
  );
}
export async function lesson(c: Context, key: string) {
  allow(c, "staff", "coach");
  return one(
    c,
    `SELECT s.*, coalesce((SELECT revision FROM @attendance_feed WHERE session_id=s.id),0) AS feed_revision FROM @classSession s WHERE public_id=? AND archived_at IS NULL AND (? OR EXISTS(SELECT 1 FROM @persons p WHERE p.user_id=? AND p.isCoach=1 AND p.archived_at IS NULL AND (p.id=s.coach_id OR p.id IN(SELECT coach_id FROM @classInstructor WHERE session_id=s.id))))`,
    key,
    Number(office(c)),
    c.userId,
  );
}
export async function linked(c: Context, code: string, financial = false) {
  const p = await person(c, code);
  if (office(c)) return p;
  if (
    c.roles.includes("guardian") &&
    (await stmt(
      c,
      "SELECT 1 FROM @guardian_access a JOIN @contacts t ON t.id=a.contact_id JOIN @personContact l ON l.contact_id=t.id AND l.person_id=a.person_id WHERE a.user_id=? AND a.person_id=? AND l.guardian=1 AND t.archived_at IS NULL",
      c.userId,
      p,
    ).first())
  )
    return p;
  if (!c.roles.includes("student")) fail("FORBIDDEN");
  const self = await one(
    c,
    "SELECT birthDate FROM @persons WHERE user_id=? AND id=?",
    c.userId,
    p,
  );
  if (financial) {
    const s = await settings(c);

    if (
      Temporal.PlainDate.compare(
        Temporal.Now.plainDateISO(s.timezone),
        Temporal.PlainDate.from(String(self.birthDate)).add({
          years: s.adultAge,
        }),
      ) < 0
    )
      fail("FORBIDDEN");
  }
  return p;
}
