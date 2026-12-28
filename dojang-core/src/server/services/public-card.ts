import { visibleFields } from "./card-visibility";
import { cardLabels } from "../../lib/card-visibility";
import type { R2Bucket } from "@cloudflare/workers-types";
import { Buffer } from "node:buffer";
import type { Database } from "../db";
import { beltByName, beltColor } from "../../ranks";
export function cardUrl(origin: string, token: unknown) {
  if (typeof token !== "string" || !/^[a-f0-9]{32}$/.test(token))
    throw Error("Missing card");
  return new URL("/id/" + token, origin).href;
}
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export async function publicCard(db: Database, req: Request, files?: R2Bucket) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Referrer-Policy": "no-referrer",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  };
  const token = /^\/id\/([a-f0-9]{32})$/.exec(new URL(req.url).pathname)?.[1];
  const card =
    token && req.method === "GET"
      ? await db.$client
          .prepare(
            `SELECT p.firstName,p.lastName,p.birthDate,p.photo_key,r.name AS rank,
 m.card_visibility,m.blood_type,m.allergies,m.conditions,m.instructions,m.emergency_name,m.emergency_relationship,m.emergency_phone,
 (SELECT json_group_array(json_object('name',c.name,'relationship',pc.relationship,'phone',c.phone))
 FROM "dojang-core_personContact" pc JOIN "dojang-core_contacts" c ON c.id=pc.contact_id
 WHERE pc.person_id=p.id AND pc.emergency=1 AND c.archived_at IS NULL) AS contacts
 FROM "dojang-core_persons" p JOIN "dojang-core_ranks" r ON r.id=p.currentRank
 JOIN "dojang-core_registration" g ON g.person_id=p.id
 LEFT JOIN "dojang-core_medical" m ON m.person_id=p.id
 WHERE p.card_token=? AND p.archived_at IS NULL`,
          )
          .bind(token)
          .first<{
            firstName: string;
            lastName: string;
            birthDate: string;
            rank: string;
            photo_key: string | null;
            contacts: string;
            emergency_name: string | null;
            emergency_relationship: string | null;
            emergency_phone: string | null;
            card_visibility: number | null;
            blood_type: string | null;
            allergies: string | null;
            conditions: string | null;
            instructions: string | null;
          }>()
      : null;
  if (!card)
    return new Response("Carné no disponible", { status: 404, headers });
  const show = new Set(visibleFields(card.card_visibility ?? 0));
  const belt = show.has("rank") ? beltByName(card.rank) : undefined;
  const photo =
    show.has("photo") && card.photo_key && files
      ? await files.get(card.photo_key)
      : null;
  const date = new Intl.DateTimeFormat("es-NI", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(card.birthDate + "T12:00:00Z"));
  const contacts: {
    name: string | null;
    phone: string | null;
    relationship: string | null;
  }[] = show.has("contacts") ? JSON.parse(card.contacts) : [];
  if (
    show.has("emergency") &&
    (card.emergency_name || card.emergency_phone || card.emergency_relationship)
  )
    contacts.unshift({
      name: card.emergency_name,
      phone: card.emergency_phone,
      relationship: card.emergency_relationship,
    });
  const rows = contacts.map(({ name, phone, relationship }) => {
    const number = phone?.replace(/[^+0-9]/g, "");
    return `<div class="contact"><div><b>${escape(name || "Contacto de emergencia")}</b><small>${escape(relationship || "")}</small></div>${number && phone ? `<a href="tel:${number}">${escape(phone)}</a>` : "Sin teléfono"}</div>`;
  });
  const details = (
    [
      ["blood", card.blood_type],
      ["allergies", card.allergies],
      ["conditions", card.conditions],
      ["instructions", card.instructions],
    ] as const
  )
    .filter(([key]) => show.has(key))
    .map(
      ([key, value]) =>
        `<dt>${cardLabels[key]}</dt><dd>${escape(value || "Sin datos")}</dd>`,
    )
    .join("");
  const identity = show.has("name")
    ? `<h1>${escape(card.firstName)}<br>${escape(card.lastName)}</h1>`
    : "";
  const facts =
    (show.has("birth")
      ? `<div><small>Fecha de nacimiento</small>${escape(date)}</div>`
      : "") +
    (show.has("rank")
      ? `<div><small>Grado</small><i></i>${escape(card.rank)}</div>`
      : "");
  const emergency =
    show.has("emergency") || show.has("contacts")
      ? [...new Set(rows)].join("") || "<p>Sin contactos registrados</p>"
      : "";
  return new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carné digital · Ji Do Kwan</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100svh;padding:16px;display:grid;place-items:center;background:#edf1f7;font:16px system-ui,sans-serif;color:#101f39}
main{width:min(100%,448px);background:white;border-radius:18px;overflow:hidden;box-shadow:0 12px 38px #0a224311,0 0 0 1px #17386912;text-align:center}
header{display:flex;align-items:center;text-align:left;gap:12px;padding:20px 6%}header img{width:68px}strong{font-size:20px;letter-spacing:-.7px}small{display:block;font-size:13px;color:#53627b;margin-top:3px}
section{background:#102957;position:relative;isolation:isolate;overflow:hidden;color:white;padding:24px 16px 28px}
section:before,section:after{content:"";position:absolute;z-index:-1;inset:-90% -63% auto auto;border:44px solid #16376d;width:420px;height:420px;transform:rotate(36deg)}
section:after{inset:auto auto -108% -72%}
.face{width:148px;aspect-ratio:1;object-fit:cover;border:4px solid white;border-radius:50%;display:block;margin:0 auto 18px}
h1{font-size:27px;letter-spacing:-.9px;margin:0;line-height:1.12}
article{display:flex;justify-content:space-between;padding:22px 6%;text-align:left;gap:10px;font-weight:650;font-size:clamp(13px,3.6vw,16px)}
article small{font-weight:500;margin:0 0 8px}
i{display:inline-block;background:#141823;border-block:2px solid #343843;border-radius:2px;width:28px;height:11px;margin-right:6px}

.face{width:116px;margin-bottom:12px}section{padding:18px}h1{font-size:24px}article{padding-block:16px}
footer{text-align:left;padding:0 6% 22px;font-size:15px;line-height:1.4}
h2{font-size:18px;border-top:1px solid #d7dfea;padding-top:16px;margin:0 0 4px}
.contact{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid #e6ebf2}
.contact small{margin:0}
a{color:#1749ac;font-weight:650;text-decoration:underline;text-underline-offset:3px;padding:10px 0}
dl{margin:0}dt{font-weight:700;margin-top:14px;font-size:14px}dd{margin:3px 0 0}dt:first-child{color:#a7282d}
@media(max-width:380px){header{gap:7px}header img{width:48px}label{max-width:60px}article{flex-wrap:wrap}}
label{margin-left:auto;font-size:10px;letter-spacing:1.4px;color:#234f9f;font-weight:750}
main{overflow-wrap:anywhere}dd{white-space:pre-wrap}i{background:${belt ? beltColor(belt) : "#eee"};border:1px solid #0003}</style>
<main><header><img src="/ji-do-kwan.png" alt=""><div><strong>Ji Do Kwan</strong><small>Ciudad El Doral</small></div><label>CARNÉ DIGITAL</label></header>
<section>${photo ? `<img class="face" alt="" src="data:image/jpeg;base64,${Buffer.from(await photo.arrayBuffer()).toString("base64")}">` : ""}${identity || (!photo ? "<h1>Carné digital</h1>" : "")}</section>
${facts ? `<article>${facts}</article>` : ""}
${emergency || details ? `<footer><h2>Emergencias</h2>${emergency}<dl>${details}</dl></footer>` : ""}</main></html>`,
    { headers },
  );
}
