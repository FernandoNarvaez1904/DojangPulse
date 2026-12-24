import { range, order, times } from "../../../browse";
import { type Context, z, student, rows, linked } from "../../../core";

export const meGetPromotionsInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function meGetPromotions(
  c: Context,
  i: z.output<typeof meGetPromotionsInput>,
) {
  const sort = order(i.sort);
  return rows(
    c,
    `SELECT a.id,a.public_id,ec.exam_id,ec.final_score/100.0 final_score,fromRank,toRank,success,recorded_at,EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=a.id) corrected FROM @rankPromotion a LEFT JOIN @exam_candidate ec ON ec.promotion_id=a.id WHERE a.studentId=? AND a.recorded_at>=? AND a.recorded_at<? ORDER BY a.recorded_at ${sort},a.id ${sort} LIMIT ? OFFSET ?`,
    await linked(c, i.studentId),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
