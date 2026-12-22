import { type Context, z, id, student, one, linked } from "../../../core";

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
    "SELECT firstName,lastName FROM @persons WHERE id=?",
    p,
  );
  return {
    ...info,
    studentId: i.studentId,
    barcode: toSVG({
      bcid: "code128",
      text: i.studentId,
      scale: 2,
      height: 12,
    }),
    qr: toSVG({ bcid: "qrcode", text: i.studentId, scale: 3 }),
  };
}
