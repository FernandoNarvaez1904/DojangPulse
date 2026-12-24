import {
  allow,
  fail,
  guard,
  name,
  office,
  one,
  person,
  stmt,
  ulid,
  z,
  type Context,
  type Row,
} from "./core";
import { examDate } from "./exam-calendar";

export const rubric = z
  .strictObject({
    passingScore: z.number().int().min(1).max(100),
    criteria: z
      .array(
        z.strictObject({
          name: z.string().trim().min(1).max(48),
          weight: z.number().int().min(1).max(100),
        }),
      )
      .min(1)
      .max(12),
  })
  .refine(
    (r) =>
      r.criteria.reduce((n, item) => n + item.weight, 0) === 100 &&
      new Set(r.criteria.map((item) => item.name.toLowerCase())).size ===
        r.criteria.length,
  );

export const examOptions = {
  name,
  feeMinor: z.number().int().min(0).max(1e12).default(0),
  rubric: rubric.optional(),
};
export const seriesOptions = {
  ...examOptions,
  firstDate: examDate,
  intervalMonths: z.number().int().min(1).max(36),
  endDate: examDate.optional(),
};

export function examInfo(row: Row) {
  return {
    ...row,
    rubric: row.rubric ? rubric.parse(JSON.parse(String(row.rubric))) : null,
  };
}
export const onPanel = `EXISTS(SELECT 1 FROM @examiner x JOIN @persons p ON p.id=x.coach_id
 WHERE x.exam_id=e.public_id AND p.isCoach=1 AND p.archived_at IS NULL AND p.user_id=?)`;

export async function readExam(c: Context, id: string) {
  allow(c, "staff", "coach");
  return one(
    c,
    `SELECT e.* FROM @examination e WHERE public_id=? AND (? OR ${onPanel})`,
    id,
    Number(office(c)),
    c.userId,
  );
}

export async function examinerId(c: Context, examId: string, coachId: string) {
  allow(c, "coach");
  const coach = await person(c, coachId);
  await one(
    c,
    `SELECT 1 FROM @examiner x JOIN @persons p ON p.id=x.coach_id
    WHERE x.exam_id=? AND x.coach_id=? AND p.isCoach=1 AND (? OR p.user_id=?)`,
    examId,
    coach,
    Number(c.roles.includes("admin")),
    c.userId,
  );
  return coach;
}
export function panelGuard(c: Context, examId: string, coach: number) {
  return guard(
    c,
    `EXISTS(SELECT 1 FROM @examiner x JOIN @persons p ON p.id=x.coach_id
    WHERE x.exam_id=? AND x.coach_id=? AND p.isCoach=1 AND p.archived_at IS NULL AND (? OR p.user_id=?))`,
    examId,
    coach,
    Number(c.roles.includes("admin")),
    c.userId,
  );
}

export function notice(
  c: Context,
  examId: string,
  event: "registered" | "moved" | "cancelled" | "result" | "withdrawn",
  studentId: number | null = null,
) {
  return stmt(
    c,
    `INSERT INTO @outbox_event(id,kind,payload,created_at)
    SELECT ?||'-'||student_id,'exam.notify',json_object('id',exam_id,'student',student_id,'event',?),?
    FROM @exam_candidate WHERE exam_id=? AND (? IS NULL OR student_id=?)`,
    ulid(),
    event,
    Date.now(),
    examId,
    studentId,
    studentId,
  );
}

// Never erase an invoice or silently refund a payment. Reverse payments first.
export function voidCharges(
  c: Context,
  examId: string,
  reason: string,
  p: number | null = null,
) {
  const charges =
    "SELECT fee_id FROM @exam_candidate WHERE exam_id=? AND (? IS NULL OR student_id=?)";
  return [
    guard(
      c,
      `NOT EXISTS(SELECT 1 FROM @payment p WHERE fee_id IN (${charges})
      AND p.amount_minor>coalesce((SELECT sum(amount) FROM @payment_reversal WHERE payment_id=p.id),0))`,
      examId,
      p,
      p,
    ),
    stmt(
      c,
      `INSERT INTO @fee_adjustment(fee_id,amount,reason,actor,recorded_at)
     SELECT id,-outstanding,?,?,? FROM @balance WHERE id IN (${charges}) AND outstanding<>0`,
      reason,
      c.userId,
      Date.now(),
      examId,
      p,
      p,
    ),
  ];
}

export function validateTransition(from: Row, to: Row) {
  if (
    from.id === to.id ||
    (from.nextRankId && from.nextRankId !== to.id) ||
    (to.prevRankId && to.prevRankId !== from.id)
  )
    fail();
}
