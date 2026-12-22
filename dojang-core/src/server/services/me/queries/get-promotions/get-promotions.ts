import {
  type Context,
  z,
  id,
  student,
  page,
  rows,
  linked,
} from "../../../core";

export const meGetPromotionsInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function meGetPromotions(
  c: Context,
  i: z.output<typeof meGetPromotionsInput>,
) {
  return rows(
    c,
    "SELECT a.id,fromRank,toRank,success,recorded_at,EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=a.id) corrected FROM @rankPromotion a WHERE studentId=? AND a.id>? ORDER BY a.id LIMIT ?",
    await linked(c, i.studentId),
    i.after,
    i.limit,
  );
}
