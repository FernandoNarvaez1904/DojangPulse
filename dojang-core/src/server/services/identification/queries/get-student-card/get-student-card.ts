import { cardUrl } from "../../../public-card";
import { type Context, z, student, one, linked } from "../../../core";

export const identificationGetStudentCardInput = z.strictObject({
  studentId: student,
});
export async function identificationGetStudentCard(
  c: Context,
  i: z.output<typeof identificationGetStudentCardInput>,
) {
  const p = await linked(c, i.studentId);
  const { toSVG } = await import("bwip-js/generic");
  const info = await one(
    c,
    "SELECT firstName,lastName,card_token,r.name AS rankName FROM @persons p JOIN @ranks r ON r.id=p.currentRank WHERE p.id=? AND p.isCoach=0 AND p.archived_at IS NULL",
    p,
  );
  const url = cardUrl(c.config.BETTER_AUTH_URL, info.card_token);
  return {
    url,
    firstName: info.firstName,
    lastName: info.lastName,
    rankName: info.rankName,
    studentId: i.studentId,
    barcode: toSVG({
      bcid: "code128",
      text: i.studentId,
      scale: 2,
      height: 12,
    }),
    qr: toSVG({ bcid: "qrcode", text: url, scale: 3 }),
  };
}
