import { cardUrl } from "./public-card";
import { authorize } from "../api/policy";
import type { R2Bucket } from "@cloudflare/workers-types";
import {
  type Context,
  settings,
  linked,
  one,
  write,
  guard,
  stmt,
  allow,
  fail,
} from "./core";
import { PDFDocument } from "pdf-lib";
import { Temporal } from "@js-temporal/polyfill";
import { printFormat, studentCard, type CardAssets } from "./student-card";
export async function serve(
  c: Context,
  bucket: R2Bucket,
  request: Request,
  art?: CardAssets,
) {
  const [, , kind, code, key] = new URL(request.url).pathname.split("/");
  if (kind === "poomsae") {
    allow(c, "student", "guardian");
    const path = new URL(request.url).pathname;
    if (
      request.method !== "GET" ||
      !/^\/files\/poomsae\/v1\/[a-z]+(?:-[0-9]+){0,2}\.mp4$/.test(path)
    )
      fail("NOT_FOUND");
    return streamPoomsae(
      bucket,
      path.slice("/files/".length),
      request.headers.get("range"),
    );
  }
  if (!code || !/^JDK-[0-9A-HJKMNP-TV-Z]{8}$/.test(code)) fail("NOT_FOUND");
  if (kind === "exam-sheet" || kind === "certificate") {
    if (!key || request.method !== "GET") fail("NOT_FOUND");
    const { examDocument } = await import("./exam-documents");
    return examDocument(c, kind, code, key);
  }
  if (kind !== "card" && kind !== "photo") fail("NOT_FOUND");
  if (kind === "card") allow(c);
  await authorize(
    c,
    kind === "card"
      ? "identification.getStudentCard"
      : request.method === "GET"
        ? "students.get"
        : "students.update",
  );
  const p = await linked(c, code!);
  const profile = await one(
    c,
    "SELECT p.firstName,p.lastName,p.birthDate,p.photo_key,p.card_token,r.name rank FROM @persons p JOIN @ranks r ON r.id=p.currentRank WHERE p.id=?",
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
  if (kind === "photo" && ["PUT", "DELETE"].includes(request.method)) {
    allow(c);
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
  const format = printFormat.safeParse(
    new URL(request.url).searchParams.get("format") ?? "card",
  );
  if (!format.success) fail("BAD_REQUEST");
  const school = await settings(c);
  const contact =
    school.phone.replace(/\D/g, "").length >= 3
      ? school.phone
      : new URL(c.config.BETTER_AUTH_URL).hostname;
  const bytes = await studentCard(
    {
      studentId: code,
      url: cardUrl(c.config.BETTER_AUTH_URL, profile.card_token),
      firstName: String(profile.firstName),
      lastName: String(profile.lastName),
      birthDate: String(profile.birthDate),
      rank: String(profile.rank),
      photo: await photo?.arrayBuffer(),
      issued: Temporal.Now.plainDateISO(school.timezone).toString(),
      contact,
    },
    format.data,
    art,
  );
  const result = send(bytes, "application/pdf");
  result.headers.set(
    "Content-Disposition",
    'inline; filename="Ji-Do-Kwan-' + code + "-" + format.data + '.pdf"',
  );
  return result;
}

async function streamPoomsae(
  bucket: R2Bucket,
  key: string,
  range: string | null,
) {
  const meta = await bucket.head(key);
  if (!meta) return new Response(null, { status: 404 });
  const { size } = meta;
  let offset = 0,
    end = size - 1;
  if (range !== null) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const invalid = () =>
      new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + size },
      });
    if (!match || (!match[1] && !match[2])) return invalid();
    if (!match[1]) offset = Math.max(0, size - Number(match[2]));
    else {
      offset = Number(match[1]);
      if (match[2]) end = Math.min(end, Number(match[2]));
    }
    if (offset > end) return invalid();
  }
  const length = end - offset + 1;
  const object = await bucket.get(key, { range: { offset, length } });
  if (!object) return new Response(null, { status: 404 });
  return new Response(object.body as unknown as ReadableStream, {
    status: range ? 206 : 200,
    headers: {
      "Content-Type": "video/mp4",
      "Cache-Control": "private, no-store",
      "Accept-Ranges": "bytes",
      "Content-Length": String(length),
      ...(range ? { "Content-Range": `bytes ${offset}-${end}/${size}` } : {}),
    },
  });
}
