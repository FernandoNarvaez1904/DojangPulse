import { type Context, z, student, linked, rows } from "../../../core";
import { range, order, dates } from "../../../browse";
export const meGetExaminationsInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function meGetExaminations(
  c: Context,
  i: z.output<typeof meGetExaminationsInput>,
) {
  return rows(
    c,
    `SELECT e.public_id,e.name,e.date,e.state,e.series_id,e.cycle,a.from_rank,a.to_rank,h.public_id promotionId,h.success,a.final_score/100.0 final_score,pc.id IS NOT NULL corrected
 FROM @exam_candidate a JOIN @examination e ON a.exam_id=e.public_id LEFT JOIN @rankPromotion h ON h.id=a.promotion_id LEFT JOIN @promotion_correction pc ON pc.promotion_id=h.id
 WHERE a.student_id=? AND e.date BETWEEN ? AND ? ORDER BY e.date ${order(i.sort)},e.public_id LIMIT ? OFFSET ?`,
    await linked(c, i.studentId),
    ...dates(i),
    i.limit + 1,
    c.position ?? 0,
  );
}
