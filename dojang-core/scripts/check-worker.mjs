import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const browserTest = process.argv.includes("--authenticator");
const origin = browserTest ? "http://127.0.0.1:4179" : "http://localhost:3000";
const root = resolve(".cloudflare/output/v1/workers/default/bundle");
const files = readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith(".js"))
  .sort((a, b) => (a === "index.js" ? -1 : b === "index.js" ? 1 : 0));
const mf = new Miniflare(
  convertV4MiniflareOptions({
    cf: false,
    ...(browserTest
      ? {
          host: "127.0.0.1",
          port: 4179,
        }
      : {}),
    compatibilityDate: "2026-10-01",
    compatibilityFlags: ["nodejs_compat"],
    modulesRoot: root,
    modules: files.map((f) => ({ type: "ESModule", path: resolve(root, f) })),
    d1Persist: false,
    d1Databases: ["DB"],
    r2Buckets: ["PRIVATE_FILES"],
    r2Persist: false,
    bindings: {
      BETTER_AUTH_URL: origin,
      INVITATION_SECRET: crypto.randomUUID(),
      BETTER_AUTH_SECRET: crypto.randomUUID(),
      BUILD_SHA: "smoke",
    },
  }),
);
try {
  const db = await mf.getD1Database("DB");
  for (const file of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    const sql = readFileSync("migrations/" + file, "utf8")
      .split("--> statement-breakpoint")
      .filter((s) => s.trim());
    await db.batch(sql.map((s) => db.prepare(s)));
  }
  const anonymous = await mf.dispatchFetch(origin + "/portal", {
    redirect: "manual",
  });
  assert.ok([302, 307].includes(anonymous.status), String(anonymous.status));
  assert.equal(
    new URL(anonymous.headers.get("location"), origin).pathname,
    "/",
  );
  for (const path of [
    "/health",
    "/ready",
    "/version",
    "/",
    "/auth/get-session",
  ]) {
    const res = await mf.dispatchFetch(origin + path);
    const text = await res.text();
    assert.equal(res.status, 200, path + text.slice(0, 100));
    if (path === "/") assert.match(text, /type="password"/);
  }
  for (const path of [
    "docs",
    "openapi.json",
    "attendance/stream?classId=" + "a".repeat(32),
    "groups/list",
  ]) {
    const response = await mf.dispatchFetch(
      origin + "/rpc/v1/" + path,
      path === "groups/list"
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: '{"json":{}}',
          }
        : {},
    );
    assert.equal(response.status, 401, path);
  }
  console.log("Built Worker smoke checks passed");
  if (browserTest) {
    const { checkAuthenticator } = await import("./check-authenticator.mjs");
    await checkAuthenticator(db, origin);
  }
} finally {
  await mf.dispose();
}
