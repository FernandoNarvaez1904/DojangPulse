import {
  allow,
  name,
  one,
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

export async function readExam(c: Context, id: string) {
  allow(c);
  return one(c, `SELECT e.* FROM @examination e WHERE public_id=?`, id);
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
