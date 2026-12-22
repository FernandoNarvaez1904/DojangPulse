import { Temporal } from "@js-temporal/polyfill";
import {
  type Context,
  stmt,
  guard,
  one,
  settings,
  ulid,
  write,
  digest,
  fail,
} from "./core";
export async function generate(
  c: Context,
  membershipId: number,
  period: string,
) {
  const s = await settings(c);
  const month = Temporal.PlainYearMonth.from(period);
  const start = month.toPlainDate({ day: 1 });
  const end = start.with({ day: start.daysInMonth });
  const due = start.with({ day: Math.min(s.billingDay, start.daysInMonth) });
  const m = await one(c, "SELECT * FROM @membership WHERE id=?", membershipId);
  if (
    m.paused ||
    String(m.starts_on) > end.toString() ||
    (m.ends_on && m.ends_on < start.toString())
  )
    return [];
  const terms = await stmt(
    c,
    "SELECT monthly_fee_minor fee FROM @membership_terms WHERE membership_id=? AND period<=? ORDER BY period DESC LIMIT 1",
    membershipId,
    period,
  ).first<{ fee: number }>();
  const rate = terms?.fee ?? Number(m.monthly_fee_minor);
  const first = Temporal.PlainDate.from(String(m.starts_on));
  const partial = Temporal.PlainDate.compare(first, start) > 0;
  if (partial && s.firstMonth === "next") return [];
  const charge =
    partial && s.firstMonth === "prorated"
      ? Math.round((rate * (end.day - first.day + 1)) / end.day)
      : rate;
  return write(c, "fees.generate", String(m.public_id), [
    stmt(
      c,
      `INSERT INTO @fee(public_id,membership_id,period,due_on,amount_minor)
 SELECT ?,id,?,?,? FROM @membership WHERE id=? AND paused=0 AND monthly_fee_minor=? AND ends_on IS ? AND coalesce((SELECT monthly_fee_minor FROM @membership_terms WHERE membership_id=? AND period<=? ORDER BY period DESC LIMIT 1),monthly_fee_minor)=? ON CONFLICT(membership_id,period) DO NOTHING RETURNING id,public_id,amount_minor`,
      ulid(),
      period,
      due.toString(),
      charge,
      membershipId,
      Number(m.monthly_fee_minor),
      m.ends_on ?? null,
      membershipId,
      period,
      rate,
    ),
  ]);
}
type Payment = {
  feeId: number;
  amount: number;
  method: string;
  reference?: string;
  idempotencyKey: string;
};
export async function pay(c: Context, i: Payment) {
  const hash = await digest(JSON.stringify(i));
  const prior = async () => {
    const row = await stmt(
      c,
      "SELECT digest,result FROM @idempotency_key WHERE actor=? AND operation='payment' AND key=?",
      c.userId,
      i.idempotencyKey,
    ).first<{ digest: string; result: string }>();
    if (!row) return;
    if (row.digest !== hash) fail();
    return JSON.parse(row.result) as { paymentId: string; receiptId: string };
  };
  const existing = await prior();
  if (existing) return existing;
  const s = await settings(c),
    result = { paymentId: ulid(), receiptId: ulid() };
  try {
    await write(c, "payments.record", result.paymentId, [
      stmt(
        c,
        "INSERT INTO @idempotency_key VALUES(?,'payment',?,?,?)",
        c.userId,
        i.idempotencyKey,
        hash,
        JSON.stringify(result),
      ),
      stmt(
        c,
        "INSERT INTO @payment(public_id,fee_id,amount_minor,method,reference) VALUES(?,?,?,?,?)",
        result.paymentId,
        i.feeId,
        i.amount,
        i.method,
        i.reference ?? null,
      ),
      stmt(
        c,
        `INSERT INTO @receipt(public_id,payment_id,snapshot)
 SELECT ?,pay.id,json_object('school',?,'prefix',?,'studentId',r.student_id,'student',p.firstName||' '||p.lastName,'currency',m.currency,'precision',?,'period',f.period,'amount',pay.amount_minor,'balance',f.outstanding,'method',pay.method,'actor',?,'time',pay.recorded_at)
 FROM @payment pay JOIN @balance f ON f.id=pay.fee_id JOIN @membership m ON m.id=f.membership_id JOIN @persons p ON p.id=m.person_id JOIN @registration r ON r.person_id=p.id WHERE pay.public_id=?`,
        result.receiptId,
        s.name,
        s.receiptPrefix,
        s.precision,
        c.userId,
        result.paymentId,
      ),
      guard(c),
      stmt(
        c,
        "INSERT INTO @outbox_event(id,kind,payload,created_at) VALUES(?,'receipt.generate',?,?)",
        ulid(),
        JSON.stringify({ id: result.receiptId }),
        Date.now(),
      ),
    ]);
    return result;
  } catch (e) {
    const replay = await prior();
    if (replay) return replay;
    throw e;
  }
}

export async function correction(
  c: Context,
  operation: string,
  input: { idempotencyKey: string; reason: string },
  subject: string,
  statements: ReturnType<typeof stmt>[],
) {
  const hash = await digest(JSON.stringify(input));
  const replay = async () => {
    const existing = await stmt(
      c,
      "SELECT digest FROM @idempotency_key WHERE actor=? AND operation=? AND key=?",
      c.userId,
      operation,
      input.idempotencyKey,
    ).first<{ digest: string }>();
    if (existing && existing.digest !== hash) fail();
    return !!existing;
  };
  if (await replay()) return { recorded: true };
  try {
    await write(
      c,
      operation,
      subject,
      [
        stmt(
          c,
          "INSERT INTO @idempotency_key(actor,operation,key,digest) VALUES(?,?,?,?)",
          c.userId,
          operation,
          input.idempotencyKey,
          hash,
        ),
        ...statements,
      ],
      input.reason,
    );
  } catch (error) {
    if (!(await replay())) throw error;
  }
  return { recorded: true };
}
