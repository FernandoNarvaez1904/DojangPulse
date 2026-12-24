import { range, order, times } from "../../../browse";
import { type Context, allow, z, student, rows, person } from "../../../core";

export const promotionsListInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function promotionsList(
  c: Context,
  i: z.output<typeof promotionsListInput>,
) {
  allow(c, "staff");
  const sort = order(i.sort);
  return rows(
    c,
    `SELECT p.*,ec.exam_id,ec.final_score/100.0 final_score,a.reason correction FROM @rankPromotion p LEFT JOIN @exam_candidate ec ON ec.promotion_id=p.id LEFT JOIN @promotion_correction a ON a.promotion_id=p.id WHERE p.studentId=? AND p.recorded_at>=? AND p.recorded_at<? ORDER BY p.recorded_at ${sort},p.id ${sort} LIMIT ? OFFSET ?`,
    await person(c, i.studentId),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
