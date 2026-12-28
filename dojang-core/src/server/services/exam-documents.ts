import { isShinsa } from "../../lib/shinsa";
import { beltByName } from "../../ranks";
import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFPage,
  type PDFFont,
} from "pdf-lib";
import { authorize } from "../api/policy";
import { type Context, fail, linked, one, person, settings, z } from "./core";
import { publicId } from "./identity";
import { examInfo, readExam } from "./exam";

const blue = rgb(0.035, 0.18, 0.49),
  red = rgb(0.82, 0.1, 0.08),
  ink = rgb(0.09, 0.13, 0.22),
  line = rgb(0.74, 0.8, 0.87);
function drawBelt(page: PDFPage, name: string, x: number, y: number) {
  const belt = beltByName(name);
  if (belt) {
    const paint = (hex: string) =>
      rgb(
        parseInt(hex.slice(1, 3), 16) / 255,
        parseInt(hex.slice(3, 5), 16) / 255,
        parseInt(hex.slice(5), 16) / 255,
      );
    page.drawRectangle({
      x,
      y,
      width: 62,
      height: 9,
      color: paint(belt.color),
      borderWidth: 0.5,
      borderColor: line,
    });
    if (belt.stripe)
      page.drawRectangle({
        ...(belt.code.startsWith("POOM")
          ? { x, width: 62, height: 4.5 }
          : { x: x + 45, width: 6, height: 9 }),
        y,
        color: paint(belt.stripe),
      });
  }
}
function label(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  center = false,
  color = ink,
) {
  const clean = text.normalize("NFC").replace(/[^\x20-\x7e\xa0-\xff]/gu, "?");
  const scaled = Math.min(
    size,
    (width * size) / Math.max(1, font.widthOfTextAtSize(clean, size)),
  );
  page.drawText(clean, {
    x: center ? x + (width - font.widthOfTextAtSize(clean, scaled)) / 2 : x,
    y,
    font,
    size: scaled,
    color,
  });
}

const certificate = z.object({
  school: z.string(),
  student: z.string(),
  target: z.string(),
  date: z.iso.date(),
  id: publicId,
});
export async function examDocument(
  c: Context,
  kind: "certificate" | "exam-sheet",
  code: string,
  id: string,
) {
  if (!publicId.safeParse(id).success) fail("NOT_FOUND");
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const display = await pdf.embedFont(StandardFonts.TimesRomanBold);
  if (kind === "certificate") {
    await authorize(c, "me.getExaminations");
    const row = await one(
      c,
      `SELECT a.certificate FROM @exam_candidate a JOIN @rankPromotion h ON h.id=a.promotion_id
      WHERE a.student_id=? AND a.exam_id=? AND h.success=1 AND a.certificate IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM @promotion_correction WHERE promotion_id=h.id)`,
      await linked(c, code),
      id,
    );
    const data = certificate.parse(JSON.parse(String(row.certificate)));
    const page = pdf.addPage([792, 612]);
    for (const inset of [24, 31])
      page.drawRectangle({
        x: inset,
        y: inset,
        width: 792 - inset * 2,
        height: 612 - inset * 2,
        borderWidth: inset === 24 ? 3 : 0.7,
        borderColor: blue,
      });
    const center = (
      font: PDFFont,
      text: string,
      y: number,
      size: number,
      color = ink,
    ) => label(page, font, text, 70, y, size, 652, true, color);
    center(bold, data.school, 534, 15, blue);
    page.drawRectangle({ x: 365, y: 506, width: 62, height: 3, color: red });
    center(display, "Certificado de ascenso", 440, 44, blue);
    center(regular, "Se otorga a", 389, 15);
    center(display, data.student, 335, 36);
    center(regular, "por aprobar el examen y obtener el grado de", 291, 15);
    center(bold, data.target, 245, 28, blue);
    drawBelt(page, data.target, 365, 225);
    center(regular, data.date, 204, 14);
    page.drawLine({
      start: { x: 276, y: 137 },
      end: { x: 516, y: 137 },
      color: ink,
      thickness: 1,
    });
    center(regular, code + "   /   " + data.id, 64, 10, blue);
  } else {
    await authorize(c, "examinations.getRoster");
    const exam = await readExam(c, id);
    if (exam.state === "cancelled") fail("NOT_FOUND");
    const row = await one(
      c,
      `SELECT p.firstName||' '||p.lastName student,r.name current,t.name target FROM @exam_candidate a
      JOIN @persons p ON a.student_id=p.id JOIN @ranks r ON r.id=a.from_rank JOIN @ranks t ON t.id=a.to_rank
      WHERE exam_id=? AND student_id=?`,
      id,
      await person(c, code),
    );
    const { rubric } = examInfo(exam);
    const page = pdf.addPage([612, 792]);
    const rule = (y: number) =>
      page.drawLine({
        start: { x: 46, y },
        end: { x: 566, y },
        color: line,
        thickness: 1,
      });
    page.drawRectangle({ x: 46, y: 742, width: 30, height: 4, color: red });
    label(page, bold, (await settings(c)).name, 85, 740, 12, 480, false, blue);
    label(page, bold, "Hoja de evaluación", 46, 695, 28, 520, false, blue);
    label(page, regular, String(exam.name), 46, 669, 13, 390);
    label(page, bold, String(exam.date), 473, 669, 13, 92);
    rule(652);
    label(page, bold, String(row.student), 46, 625, 17, 375);
    label(page, regular, code, 442, 625, 13, 120);
    for (const [name, x] of [
      [String(row.current), 46],
      [String(row.target), 310],
    ] as const) {
      drawBelt(page, name, x, 601);
      label(page, regular, name, x + 70, 601, 12, 181);
    }
    label(page, bold, "Criterio", 46, 556, 13, 280, false, blue);
    const official = isShinsa(rubric ?? null);
    label(
      page,
      bold,
      official ? "Máximo" : "Peso",
      365,
      556,
      13,
      55,
      false,
      blue,
    );
    label(
      page,
      bold,
      official ? "Puntos" : "Puntos / 100",
      473,
      556,
      13,
      92,
      false,
      blue,
    );
    for (let n = 0; n < 12; n++) {
      const y = 524 - n * 25,
        criterion = rubric?.criteria[n];
      if (criterion) {
        label(page, regular, criterion.name, 46, y, 12, 300);
        label(
          page,
          regular,
          criterion.weight + (official ? " pts" : "%"),
          365,
          y,
          12,
          60,
        );
      }
      rule(y - 7);
    }
    label(
      page,
      bold,
      rubric
        ? "Mínimo para aprobar   " + rubric.passingScore + " / 100"
        : "Evaluación sin rúbrica",
      46,
      211,
      12,
      270,
    );
    label(page, bold, "Resultado   __________________", 365, 211, 12, 200);
    if (official)
      label(
        page,
        regular,
        "Teoría: mínimo 16/20    |    Conducta honorable, principios y aval del Maestro obligatorios",
        46,
        245,
        10,
        510,
      );
    label(page, bold, "Observaciones", 46, 176, 12, 350);
    rule(149);
    rule(121);
    label(
      page,
      regular,
      "Observaciones   ___________________________        Firma   ______________________",
      46,
      66,
      12,
      520,
    );
  }
  return new Response((await pdf.save()).slice().buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="' + kind + "-" + code + '.pdf"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
