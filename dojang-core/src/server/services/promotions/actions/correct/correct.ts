import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  stmt,
  guard,
  write,
  one,
} from "../../../core";

export const promotionsCorrectInput = z.strictObject({
  promotionId: publicId,
  reason: name,
});
export async function promotionsCorrect(
  c: Context,
  i: z.output<typeof promotionsCorrectInput>,
) {
  allow(c);
  const h = await one(
    c,
    "SELECT * FROM @rankPromotion WHERE public_id=?",
    i.promotionId,
  );
  return write(
    c,
    "promotions.correct",
    i.promotionId,
    [
      guard(
        c,
        "NOT EXISTS(SELECT 1 FROM @rankPromotion WHERE studentId=? AND id>? AND success=1)",
        Number(h.studentId),
        Number(h.id),
      ),
      stmt(
        c,
        "INSERT INTO @promotion_correction(promotion_id,actor,reason,recorded_at) VALUES(?,?,?,?)",
        Number(h.id),
        c.userId,
        i.reason,
        Date.now(),
      ),
      stmt(
        c,
        `INSERT INTO @outbox_event(id,kind,payload,created_at)
         SELECT 'exam-correction-'||?, 'exam.notify',json_object('id',exam_id,'student',student_id,'event','correction'),?
         FROM @exam_candidate WHERE promotion_id=?`,
        i.promotionId,
        Date.now(),
        Number(h.id),
      ),
      ...(h.success
        ? [
            stmt(
              c,
              "UPDATE @persons SET currentRank=? WHERE id=? AND currentRank=?",
              Number(h.fromRank),
              Number(h.studentId),
              Number(h.toRank),
            ),
            guard(c),
          ]
        : []),
    ],
    i.reason,
  );
}
