import PDFDocument from "pdfkit";
import { Buffer } from "node:buffer";
import { toSVG } from "bwip-js/generic";
import { z } from "zod";

export const printFormat = z.enum(["card", "bleed", "letter", "a4"]);
type Format = z.infer<typeof printFormat>;
export type CardAssets = {
  logo: string;
  bold: string;
  regular: string;
  mono: string;
};
declare const __TRAZO_ASSETS__: CardAssets;
type Card = {
  firstName: string;
  lastName: string;
  studentId: string;
  rank: string;
  birthDate: string;
  issued: string;
  contact: string;
  photo?: ArrayBuffer;
};
type Doc = PDFKit.PDFDocument;
type Font = "bold" | "regular" | "mono";

const mm = 72 / 25.4,
  width = 85.6 * mm,
  height = 53.98 * mm,
  scale = width / 1000;
const blue = "#073698",
  red = "#D82219",
  navy = "#071933",
  muted = "#485774",
  white = "#ffffff";

// Artwork is in 1,000 units across the finished card, excluding bleed.
function face(p: Doc, format: Format) {
  const sheet = format === "letter" || format === "a4",
    bleed = format === "card" ? 0 : 3 * mm;
  const size: [number, number] =
    format === "letter"
      ? [612, 792]
      : format === "a4"
        ? [210 * mm, 297 * mm]
        : [width + 2 * bleed, height + 2 * bleed];
  p.addPage({ size, margin: 0 });
  const [w, h] = size,
    x = (w - width) / 2,
    y = (h - height) / 2;
  if (!sheet) {
    Object.assign(p.page.dictionary.data, {
      TrimBox: [x, y, w - x, h - y],
      BleedBox: [0, 0, w, h],
    });
  } else {
    // Both sides share a center for long-edge duplex printing.
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const xx = sx < 0 ? x : w - x,
          yy = sy < 0 ? y : h - y;
        p.lineWidth(0.35)
          .moveTo(xx + sx * 3.8 * mm, yy)
          .lineTo(xx + sx * 8 * mm, yy)
          .moveTo(xx, yy + sy * 3.8 * mm)
          .lineTo(xx, yy + sy * 8 * mm)
          .stroke("#000");
      }
  }
  p.save().translate(x, y).scale(scale);
  const edge = bleed / scale;
  p.rect(-edge, -edge, 1000 + 2 * edge, height / scale + 2 * edge).clip();
}

function text(
  p: Doc,
  str: string,
  x: number,
  y: number,
  font: Font,
  pt: number,
  color: string,
  max: number,
  tracking = 0,
  center = false,
) {
  const value = str
    .normalize("NFC")
    .replace(/[\r\n\t]/gu, " ")
    .trim();
  const gap = tracking * (value.length - 1);
  p.font(font).fontSize(pt);
  const size = Math.min(
    pt,
    ((max - gap) * pt) / Math.max(1, p.widthOfString(value)),
  );
  const options = {
    characterSpacing: tracking,
    lineBreak: false,
    baseline: "alphabetic" as const,
  };
  p.fontSize(size);
  p.fillColor(color).text(
    value,
    center ? x - p.widthOfString(value, options) / 2 : x,
    y,
    options,
  );
}

// Deterministic, tapered bristles match the brush circle on the approved proof.
function brush(
  p: Doc,
  start: number,
  end: number,
  color: string,
  thickness: number,
  seed: number,
) {
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  p.save().translate(760, 281).strokeColor(color);
  for (let i = 0; i < 124; i++) {
    const offset = (random() - 0.5) * thickness;
    let a = start + random() * 36 + offset * 0.42,
      b = end - random() * 53;
    const weight =
      0.45 + random() * (Math.abs(offset) > thickness * 0.39 ? 1.1 : 4.3);
    if (i % 11 === 0) {
      a += random() * 45;
      b += random() * 18;
    }
    for (let j = 0; j <= 50; j++) {
      const t = j / 50,
        rad =
          221 +
          offset * (1 - t * 0.79) +
          Math.sin(7 * t) * 3 +
          6 * Math.cos(3 * t) +
          random() * 1.25;
      const angle = ((a + t * (b - a)) * Math.PI) / 180;
      const x = Math.cos(angle) * rad,
        y = Math.sin(angle) * rad;
      if (j === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineWidth(weight).stroke();
  }
  p.restore();
}

function portrait(p: Doc, card: Card) {
  p.path("M493 -40 Q768 27 933 154 Q1028 238 1050 337 L1050 -50 Z").fill(red);
  p.path("M603 678 Q945 548 1004 260 L1050 245 V690 Z").fill(blue);
  brush(p, 178, 359, red, 68, 42);
  brush(p, -3, 179, blue, 65, 210);
  p.save().circle(760, 281, 187).clip();
  if (card.photo) {
    p.image(Buffer.from(card.photo), 573, 94, {
      cover: [374, 374],
      align: "center",
      valign: "center",
    });
  } else {
    p.rect(573, 94, 374, 374).fill("#E5EDF9");
    const initials = [card.firstName, card.lastName]
      .map((n) => Array.from(n.trim())[0])
      .join("")
      .toUpperCase();
    text(p, initials, 760, 328, "bold", 143, blue, 298, 0, true);
  }
  p.restore();
}

// Use explicit rank labels first. Only the approved advanced red grade has a default.
function belt(p: Doc, rank: string) {
  const match = rank.match(
    /^(.+?)\s*(?:·|[-–(])?\s*(10|[1-9])(?:\.?er|\.?º|°)?\s*(?:gup|kup)\)?$/iu,
  );
  const name = match?.[1]?.trim() ?? rank;
  const grade = match?.[2] ?? (/^rojo avanzado$/i.test(name) ? "1" : undefined);
  const color =
    (
      [
        [/rojo|red/i, red],
        [/azul|blue/i, blue],
        [/verde|green/i, "#167342"],
        [/amarillo|yellow/i, "#F5C523"],
        [/blanco|white/i, white],
        [/negro|black/i, "#111111"],
      ] as const
    ).find(([re]) => re.test(name))?.[1] ?? navy;
  p.rect(53, 547, 66, 23).fillAndStroke(color, color === white ? muted : color);
  if (grade === "1" && color === red) p.rect(100.5, 547, 7, 23).fill(navy);
  p.save()
    .strokeOpacity(0.38)
    .lineWidth(1)
    .moveTo(55, 550)
    .lineTo(117, 550)
    .moveTo(55, 567)
    .lineTo(117, 567)
    .stroke(white)
    .restore();
  if (!grade) {
    text(p, name, 136, 571, "regular", 33, navy, 384, -0.65);
    return;
  }
  const label = name + "  ·  " + grade + ".",
    suffix = grade === "1" || grade === "3" ? "er" : "º";
  p.font("regular").fontSize(33);
  const size = Math.min(
    33,
    (379 * 33) / p.widthOfString(label + suffix + " Gup"),
  );
  const gap = -0.65;
  text(p, label, 136, 571, "regular", size, navy, 380, gap);
  const ordinalX = 137 + p.widthOfString(label, { characterSpacing: gap });
  text(
    p,
    suffix,
    ordinalX,
    571 - size * 0.37,
    "regular",
    size * 0.63,
    navy,
    52,
  );
  text(
    p,
    "Gup",
    ordinalX + p.widthOfString(suffix) + size * 0.27,
    571,
    "regular",
    size,
    navy,
    99,
    gap,
  );
}

function symbol(p: Doc, id: string, qr: boolean) {
  const svg = toSVG({
    bcid: qr ? "qrcode" : "code128",
    text: id,
    scale: 2,
    ...(qr ? {} : { height: 9 }),
  });
  const box = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (!box) throw Error("Invalid barcode");
  p.save()
    .translate(qr ? 687 : 86, qr ? 51 : 440)
    .scale((qr ? 250 : 828) / Number(box[1]), (qr ? 250 : 89) / Number(box[2]));
  for (const [, attributes, d] of svg.matchAll(/<path ([^>]*)d="([^"]+)"/g)) {
    const stroke = attributes?.match(/stroke-width="([\d.]+)"/);
    if (stroke) p.path(d!).lineWidth(Number(stroke[1])).stroke("#000");
    else p.path(d!).fill("#000", "even-odd");
  }
  p.restore();
}

const date = (value: string) =>
  z.iso.date().parse(value).split("-").reverse().join("/");
export async function studentCard(
  card: Card,
  format: Format,
  art: CardAssets = __TRAZO_ASSETS__,
) {
  const p = new PDFDocument({
    autoFirstPage: false,
    margin: 0,
    font: "",
    info: { Title: "Ji Do Kwan · Carné de estudiante" },
  });
  const chunks: Buffer[] = [];
  p.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<void>((resolve, reject) => {
    p.on("end", resolve);
    p.on("error", reject);
  });
  for (const font of ["bold", "regular", "mono"] as const)
    p.registerFont(font, Buffer.from(art[font], "base64"));
  face(p, format);
  portrait(p, card);
  p.image(Buffer.from(art.logo, "base64"), 46, 36, { width: 245 });
  p.moveTo(54, 243).lineTo(114, 243).lineWidth(6).stroke(red);
  text(p, "ESTUDIANTE", 135, 253, "bold", 28, blue, 320, 5);
  text(p, card.firstName, 48, 334, "bold", 59, navy, 475, -1.8);
  text(p, card.lastName, 48, 401, "bold", 59, navy, 475, -1.8);
  text(p, "Fecha de nacimiento", 51, 471, "regular", 27, muted, 287);
  text(p, date(card.birthDate), 356, 471, "mono", 30, navy, 190);
  p.moveTo(51, 506).lineTo(502, 506).lineWidth(2).stroke("#CBD5E6");
  belt(p, card.rank);
  text(p, card.studentId, 540, 571, "mono", 32, blue, 238, 0.55);
  p.restore();
  face(p, format);
  p.path(
    "M-50 -50 H601 C514 55 475 120 446 207 Q393 324 225 330 L-50 330 Z",
  ).fill(blue);
  p.path("M-50 -50 H392 Q72 33 -40 376 Z").fill(navy);
  p.path(
    "M278 334 Q451 309 485 164 Q535 31 608 -45 H688 Q568 20 513 171 Q455 321 278 334Z",
  ).fill(red);
  p.path("M405 303 Q518 221 521 140 Q504 260 405 303Z").fill(red);
  text(p, "Ji Do Kwan", 53, 106, "bold", 67, white, 400, -2);
  text(p, "Taekwondo  /  Ciudad El Doral", 55, 154, "regular", 25, white, 375);
  text(p, "CONTACTO", 55, 216, "regular", 20, "#D8E6FF", 300, 3);
  text(p, card.contact, 55, 259, "regular", 28, white, 339);
  p.moveTo(85, 390)
    .lineTo(215, 390)
    .moveTo(785, 390)
    .lineTo(915, 390)
    .lineWidth(2)
    .stroke("#CAD5E6");
  text(p, "Fecha de emisión", 249, 401, "regular", 28, muted, 253);
  text(p, date(card.issued), 540, 401, "mono", 32, navy, 208);
  symbol(p, card.studentId, true);
  symbol(p, card.studentId, false);
  text(p, card.studentId, 500, 585, "mono", 36, navy, 600, 3, true);
  p.restore().end();
  await done;
  return new Uint8Array(Buffer.concat(chunks)).buffer;
}
