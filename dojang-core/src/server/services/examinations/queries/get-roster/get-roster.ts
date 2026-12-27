import { type Context, z, rows, isAdmin } from "../../../core";
import { publicId } from "../../../identity";
import { readExam } from "../../../exam";
import { ordered, order } from "../../../browse";
export const examinationsGetRosterInput = z.strictObject({
  examId: publicId,
  ...ordered,
});
export async function examinationsGetRoster(
  c: Context,
  i: z.output<typeof examinationsGetRosterInput>,
) {
  await readExam(c, i.examId);
  return rows(
    c,
    `SELECT a.student_id,p.firstName,p.lastName,a.from_rank,a.to_rank,
  CASE WHEN ? THEN f.public_id END feeId,h.public_id promotionId,h.success,a.final_score/100.0 final_score,pc.id IS NOT NULL corrected,
  (SELECT count(*) FROM @exam_grade g WHERE g.exam_id=a.exam_id AND g.student_id=a.student_id) gradeCount
  FROM @exam_candidate a JOIN @persons p ON p.id=a.student_id LEFT JOIN @rankPromotion h ON h.id=a.promotion_id LEFT JOIN @promotion_correction pc ON pc.promotion_id=h.id
  LEFT JOIN @fee f ON f.id=a.fee_id WHERE a.exam_id=? ORDER BY p.lastName ${order(i.sort)},p.firstName,p.id LIMIT ? OFFSET ?`,
    Number(isAdmin(c)),
    i.examId,
    i.limit + 1,
    c.position ?? 0,
  );
}
