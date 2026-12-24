import { Temporal } from "@js-temporal/polyfill";
import {
  type Context,
  rows,
  stmt,
  guard,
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
  return generateMany(c, [membershipId], period, "fees.generate");
}
export async function generateMany(
  c: Context,
  keys: number[],
  period: string,
  operation: "fees.generate" | "fees.generateBulk" = "fees.generateBulk",
) {
  const s = await settings(c);
  const month = Temporal.PlainYearMonth.from(period);
  const start = month.toPlainDate({ day: 1 });
  const end = start.with({ day: start.daysInMonth });
  const due = start.with({ day: Math.min(s.billingDay, start.daysInMonth) });
  const members = await rows(
    c,
    `SELECT m.*,coalesce((SELECT monthly_fee_minor FROM @membership_terms WHERE membership_id=m.id AND period<=? ORDER BY period DESC LIMIT 1),m.monthly_fee_minor) rate FROM @membership m WHERE m.id IN (SELECT value FROM json_each(?))`,
    period,
    JSON.stringify(keys),
  );
  if (members.length !== keys.length) fail("NOT_FOUND");
  const charges = members.flatMap((m) => {
    if (
      m.paused ||
      String(m.starts_on) > end.toString() ||
      (m.ends_on && m.ends_on < start.toString())
    )
      return [];
    const rate = Number(m.rate);
    const first = Temporal.PlainDate.from(String(m.starts_on));
    const partial = Temporal.PlainDate.compare(first, start) > 0;
    if (partial && s.firstMonth === "next") return [];
    const charge =
      partial && s.firstMonth === "prorated"
        ? Math.round((rate * (end.day - first.day + 1)) / end.day)
        : rate;

    return [{ key: ulid(), member: m.id, revision: m.revision, charge }];
  });
  if (!charges.length) return [];
  const data = JSON.stringify(charges);
  return write(
    c,
    operation,
    operation === "fees.generate" ? String(members[0]!.public_id) : period,
    [
      guard(
        c,
        "EXISTS(SELECT 1 FROM @school_settings WHERE json_extract(config,'$.billingDay')=? AND json_extract(config,'$.firstMonth')=?)",
        s.billingDay,
        s.firstMonth,
      ),
      guard(
        c,
        `(SELECT count(*) FROM @membership m JOIN json_each(?) j ON m.id=json_extract(j.value,'$.member') WHERE m.revision=json_extract(j.value,'$.revision') AND m.paused=0)=?`,
        data,
        charges.length,
      ),
      stmt(
        c,
        `INSERT INTO @fee(public_id,membership_id,period,due_on,amount_minor)
 SELECT json_extract(value,'$.key'),json_extract(value,'$.member'),?,?,json_extract(value,'$.charge') FROM json_each(?) WHERE true ON CONFLICT(membership_id,period,source) DO NOTHING RETURNING id,public_id,amount_minor`,
        period,
        due.toString(),
        data,
      ),
    ],
  );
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
 SELECT ?,pay.id,json_object('school',?,'prefix',?,'studentId',r.student_id,'student',p.firstName||' '||p.lastName,'currency',m.currency,'precision',?,'period',f.period,'source',f.source,'amount',pay.amount_minor,'balance',f.outstanding,'method',pay.method,'actor',?,'time',pay.recorded_at)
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
