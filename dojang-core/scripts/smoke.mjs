import assert from "node:assert/strict";
const staging = process.env.DOJANG_ENV === "staging";
const host = staging
  ? "https://staging-app.jidokwantkd.com"
  : "https://app.jidokwantkd.com";
const headers = staging
  ? {
      "CF-Access-Client-Id": process.env.ACCESS_ID,
      "CF-Access-Client-Secret": process.env.ACCESS_SECRET,
    }
  : {};
let cookie = "";
async function call(path, data, status = 200) {
  const r = await fetch(host + path, {
    redirect: "error",
    headers: {
      ...headers,
      cookie,
      origin: host,
      "content-type": "application/json",
    },
    method: data ? "POST" : "GET",
    body: data ? JSON.stringify(data) : undefined,
  });
  assert.equal(r.status, status, path);
  if (path.startsWith("/auth/"))
    cookie = r.headers
      .getSetCookie()
      .map((s) => s.split(";")[0])
      .join("; ");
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
if (staging) {
  assert.ok(process.env.SMOKE_EMAIL && process.env.SMOKE_PASSWORD);
  await call("/auth/sign-in/email", {
    email: process.env.SMOKE_EMAIL,
    password: process.env.SMOKE_PASSWORD,
  });
  for (const operation of [
    "groups/list",
    "students/list",
    "classes/list",
    "schedules/list",
    "settings/get",
  ])
    await call("/rpc/" + operation, { json: {} });
  await call("/auth/sign-out", {});
}
