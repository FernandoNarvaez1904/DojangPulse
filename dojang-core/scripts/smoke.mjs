import assert from "node:assert/strict";
assert.equal(process.env.DOJANG_ENV, "production");
assert.ok(process.env.GITHUB_SHA);
const host = "https://app.jidokwantkd.com";
async function call(path, data, status = 200) {
  const r = await fetch(host + path, {
    redirect: "error",
    headers: {
      origin: host,
      "content-type": "application/json",
    },
    method: data ? "POST" : "GET",
    body: data ? JSON.stringify(data) : undefined,
  });
  assert.equal(r.status, status, path);
  return r;
}
assert.equal(
  (await (await call("/version")).json()).sha,
  process.env.GITHUB_SHA,
);
await call("/health");
await call("/ready");
assert.match(await (await call("/")).text(), /type="password"/);
await call("/rpc/groups/list", { json: {} }, 401);
await call("/rpc/v1/groups/list", { json: {} }, 401);
await call("/rpc/v1/openapi.json", undefined, 401);
await call("/rpc/v1/docs", undefined, 401);
