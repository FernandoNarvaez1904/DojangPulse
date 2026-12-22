import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const root = "src/server/services/";
const router = readFileSync("src/server/router.ts", "utf8");
const actions = [];
for (const file of readdirSync(root, { recursive: true })) {
  if (!file.endsWith(".ts") || !file.match(/\/(actions|queries)\//)) continue;
  const [domain, kind, slug, name] = file.split("/");
  assert.equal(name, slug + ".ts", file);
  const operation = slug.replace(/-([a-z])/g, (_, l) => l.toUpperCase());
  const contract = domain + operation[0].toUpperCase() + operation.slice(1);
  const text = readFileSync(root + file, "utf8");
  assert.equal(text.match(/export async function/g)?.length, 1, file);
  assert.ok(text.includes("export const " + contract + "Input"), file);
  assert.ok(
    router.includes("'./services/" + file.slice(0, -3) + "'") ||
      router.includes('"./services/' + file.slice(0, -3) + '"'),
    file,
  );
  assert.ok(router.includes(contract + "Input"), file);
  if (kind === "queries")
    assert.doesNotMatch(
      text,
      /\b(INSERT INTO|DELETE FROM|UPDATE @|write\()\b/i,
      file,
    );
  actions.push(domain + "." + operation);
}
assert.equal(new Set(actions).size, actions.length);
assert.equal(actions.length, router.match(/: bind\(/g)?.length);
console.log(actions.length, "operations verified");
