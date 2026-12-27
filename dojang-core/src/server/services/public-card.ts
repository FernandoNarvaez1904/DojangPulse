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
export async function publicCard(db: Database, req: Request) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Referrer-Policy": "no-referrer",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  };
  const token = /^\/id\/([a-f0-9]{32})$/.exec(new URL(req.url).pathname)?.[1];
  const card =
    token && req.method === "GET"
      ? await db.$client
          .prepare(
            `SELECT trim(p.firstName) AS given,substr(trim(p.lastName),1,1) AS initial,substr(g.student_id,-4) AS suffix,r.name AS rank
 FROM "dojang-core_persons" p JOIN "dojang-core_registration" g ON g.person_id=p.id JOIN "dojang-core_ranks" r ON r.id=p.currentRank
 WHERE p.card_token=? AND p.archived_at IS NULL AND p.isCoach=0`,
          )
          .bind(token)
          .first<{
            given: string;
            initial: string;
            suffix: string;
            rank: string;
          }>()
      : null;
  if (!card)
    return new Response("Carné no disponible", { status: 404, headers });
  const belt = beltByName(card.rank);
  return new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carné digital · Ji Do Kwan</title>
 <style>*{box-sizing:border-box}body{margin:0;background:#edf2fa;color:#102552;font:16px system-ui;min-height:100svh;display:grid;place-items:center;padding:18px}main{width:min(100%,390px);background:white;text-align:center;border-radius:22px;overflow:hidden;box-shadow:0 18px 54px #142f591a;border-top:6px solid #cf2119}img{width:115px;margin:32px 0 14px}h1{font-size:28px;margin:12px 0;overflow-wrap:anywhere}small{display:block;color:#123e99;font-weight:700;letter-spacing:.13em}i{display:block;border:1px solid #0003;border-radius:3px;margin:22px auto 8px;width:68px;height:23px;box-shadow:inset 0 3px #ffffff40,inset 0 -3px #0001}footer{margin-top:30px;padding:20px;background:#10388d;color:white;font-weight:600}</style>
 <main><img src="/ji-do-kwan.png" alt="Ji Do Kwan"><small>CARNÉ DIGITAL</small><h1>${escape(card.given.split(/\s+/)[0] ?? "")} ${escape(card.initial)}.</h1><code>JDK-••••${escape(card.suffix)}</code>
 <i style="background:${belt ? beltColor(belt) : "#eee"}"></i>${escape(card.rank)}<footer>Ji Do Kwan · Ciudad El Doral</footer></main></html>`,
    { headers },
  );
}
