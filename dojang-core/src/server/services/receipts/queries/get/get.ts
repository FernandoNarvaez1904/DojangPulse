import { publicId } from "../../../identity";
import { type Context, z, student, one, linked } from "../../../core";

export const receiptsGetInput = z.strictObject({
  studentId: student,
  receiptId: publicId,
});
export async function receiptsGet(
  c: Context,
  i: z.output<typeof receiptsGetInput>,
) {
  const row = await one(
    c,
    "SELECT r.id,r.snapshot FROM @receipt r JOIN @payment p ON p.id=r.payment_id JOIN @fee f ON f.id=p.fee_id JOIN @membership m ON m.id=f.membership_id WHERE m.person_id=? AND r.public_id=?",
    await linked(c, i.studentId, true),
    i.receiptId,
  );
  const { actor, ...snapshot } = JSON.parse(String(row.snapshot));
  return { ...snapshot, number: snapshot.prefix + "-" + String(row.id) };
}
