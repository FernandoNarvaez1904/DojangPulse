import {
  type Context,
  allow,
  z,
  id,
  student,
  page,
  rows,
  person,
} from "../../../core";

export const promotionsListInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function promotionsList(
  c: Context,
  i: z.output<typeof promotionsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT p.*,a.reason correction FROM @rankPromotion p LEFT JOIN @promotion_correction a ON a.promotion_id=p.id WHERE studentId=? AND p.id>? ORDER BY p.id LIMIT ?",
    await person(c, i.studentId),
    i.after,
    i.limit,
  );
}
