import { authorize } from "../api/policy";
import type { R2Bucket } from "@cloudflare/workers-types";
import {
  type Context,
  linked,
  one,
  write,
  guard,
  stmt,
  allow,
  fail,
} from "./core";
import { PDFDocument, rgb } from "pdf-lib";
import { toSVG } from "bwip-js/generic";
export async function serve(c: Context, bucket: R2Bucket, request: Request) {
  const [, , kind, code, key] = new URL(request.url).pathname.split("/");
  if (!code || !/^JDK-[0-9A-HJKMNP-TV-Z]{8}$/.test(code)) fail("NOT_FOUND");
  if (kind === "exam-sheet" || kind === "certificate") {
    if (!key || request.method !== "GET") fail("NOT_FOUND");
    const { examDocument } = await import("./exam-documents");
    return examDocument(c, kind, code, key);
  }
  await authorize(
    c,
    kind === "receipt"
      ? "receipts.get"
      : kind === "card"
        ? "identification.getStudentCard"
        : request.method === "GET"
          ? "students.get"
          : "students.update",
  );
  const p = await linked(c, code!, kind === "receipt");
  const profile = await one(
    c,
    "SELECT firstName,lastName,photo_key FROM @persons WHERE id=?",
    p,
  );
  const send = (body: BodyInit, mime: string) =>
    new Response(body, {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  if (kind === "receipt" && key && request.method === "GET") {
    await one(
      c,
      "SELECT 1 FROM @receipt r JOIN @payment p ON p.id=r.payment_id JOIN @fee f ON f.id=p.fee_id JOIN @membership m ON m.id=f.membership_id WHERE r.public_id=? AND m.person_id=?",
      key,
      p,
    );
    const file = await bucket.get("receipts/" + key + ".pdf");
    return file
      ? send(await file.arrayBuffer(), "application/pdf")
      : new Response(null, { status: 202, headers: { "Retry-After": "10" } });
  }
  if (kind === "photo" && ["PUT", "DELETE"].includes(request.method)) {
    allow(c, "staff");
    let path: string | null = null;
    if (request.method === "PUT") {
      if (
        request.headers.get("content-type") !== "image/jpeg" ||
        Number(request.headers.get("content-length") ?? Infinity) > 2000000
      )
        fail("BAD_REQUEST");
      const input = await request.arrayBuffer();
      if (input.byteLength > 2000000) fail("BAD_REQUEST");
      const image = await (await PDFDocument.create()).embedJpg(input);
      if (image.width > 4000 || image.height > 4000) fail("BAD_REQUEST");
      const bytes = new Uint8Array(input);
      // Remove APP1/APP13 metadata before private storage.
      const parts = [bytes.slice(0, 2)];
      let pos = 2;
      while (pos < bytes.length) {
        if (bytes[pos] !== 255) fail("BAD_REQUEST");
        const marker = bytes[pos + 1];
        if (marker === 218) {
          parts.push(bytes.slice(pos));
          break;
        }
        const length = 2 + new DataView(input).getUint16(pos + 2);
        if (length < 4 || pos + length > bytes.length) fail("BAD_REQUEST");
        if (marker !== 225 && marker !== 237)
          parts.push(bytes.slice(pos, pos + length));
        pos += length;
      }
      path = "students/" + code + "/photos/" + crypto.randomUUID() + ".jpg";
      await bucket.put(path, await new Blob(parts).arrayBuffer());
    }
    try {
      await write(c, "students.photo", code!, [
        stmt(
          c,
          "UPDATE @persons SET photo_key=? WHERE id=? AND photo_key IS ?",
          path,
          p,
          profile.photo_key ?? null,
        ),
        guard(c),
      ]);
    } catch (error) {
      if (path) await bucket.delete(path);
      throw error;
    }
    if (profile.photo_key) await bucket.delete(String(profile.photo_key));
    return new Response(null, { status: 204 });
  }
  if (request.method !== "GET" || !["photo", "card"].includes(kind ?? ""))
    fail("NOT_FOUND");
  const photo = profile.photo_key
    ? await bucket.get(String(profile.photo_key))
    : null;
  if (kind === "photo")
    return photo
      ? send(await photo.arrayBuffer(), "image/jpeg")
      : new Response(null, { status: 404 });
  const pdf = await PDFDocument.create(),
    page = pdf.addPage([242.65, 153.07]);
  const logo = await fetch(
    new URL("/ji-do-kwan.png", c.config.BETTER_AUTH_URL),
  );
  if (logo.ok)
    page.drawImage(await pdf.embedPng(await logo.arrayBuffer()), {
      x: 9,
      y: 96,
      width: 66,
      height: 46,
    });
  if (photo) {
    const jpg = await pdf.embedJpg(await photo.arrayBuffer());
    page.drawImage(jpg, { x: 17, y: 39, ...jpg.scaleToFit(51, 54) });
  }
  page.drawText(
    (profile.firstName + " " + profile.lastName)
      .slice(0, 25)
      .replace(/[^\x20-\x7e\xa0-\xff]/g, "?"),
    { x: 82, y: 131, size: 10 },
  );
  page.drawText(code!, { x: 83, y: 114, size: 11 });
  for (const bcid of ["code128", "qrcode"]) {
    const svg = toSVG({
      bcid,
      text: code!,
      scale: 2,
      ...(bcid === "code128" ? { height: 10 } : {}),
    });
    const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) ?? [];
    if (!w || !h) throw new Error("barcode size");
    const scale =
      bcid === "code128"
        ? Math.min(197 / Number(w), 22 / Number(h))
        : 65 / Number(w);
    for (const [, style, d] of svg.matchAll(/<path ([^>]*)d="([^"]+)"/g)) {
      const stroke = style?.match(/stroke-width="([\d.]+)"/);
      page.drawSvgPath(d!, {
        x: bcid === "code128" ? 18 : 115,
        y: bcid === "code128" ? 30 : 104,
        scale,
        ...(stroke
          ? { borderColor: rgb(0, 0, 0), borderWidth: Number(stroke[1]) }
          : { color: rgb(0, 0, 0) }),
      });
    }
  }
  return send((await pdf.save()).slice().buffer, "application/pdf");
}
