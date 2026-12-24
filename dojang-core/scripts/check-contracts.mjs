import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { createRouter } from "../src/server/router.ts";
import { specification } from "../src/server/api/docs.ts";
import { prerequisites } from "../src/server/api/policy.ts";
const contracts = new Map();
createRouter(undefined, undefined, undefined, contracts);
const spec = specification(contracts);
const hash = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
const paths = Object.entries(spec.paths).sort(([a], [b]) => a.localeCompare(b));
const signature = Object.fromEntries(
  paths.map(([path, entry]) => {
    const op = (entry.post ?? entry.get).operationId;
    return [path, hash([entry, prerequisites[op]])];
  }),
);
const file = "tests/contracts-v1.json";
if (process.argv.includes("--write"))
  writeFileSync(file, JSON.stringify(signature, null, 2) + "\n");
else
  assert.deepEqual(
    signature,
    JSON.parse(readFileSync(file, "utf8")),
    "Review the changed v1 API paths, schemas and permissions before updating the contract baseline",
  );
console.log(paths.length, "v1 HTTP contracts checked");
