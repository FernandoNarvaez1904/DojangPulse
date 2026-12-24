// Operates only on a new, disposable database. Never accept an existing database ID.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const run = (...args) =>
  execFileSync("cf", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
const d1 = (...args) => JSON.parse(run("d1", ...args));
const account = "5e35bc173f144491322f1b581a218c5b";
assert.deepEqual(process.argv.slice(2), ["--disposable"]);
assert.ok(!process.env.DOJANG_ENV, "Run separately from a deployment");
assert.ok(JSON.parse(run("whoami")).accounts.some((a) => a.id === account));
process.env.CLOUDFLARE_ACCOUNT_ID = account;
const name = "jidokwan-rehearsal-" + randomUUID();
const fresh = d1("create", "--name", name);
assert.equal(fresh.name, name);
const id = z.uuid().parse(fresh.uuid);
const verifyTarget = () => {
  const target = d1("get", id);
  assert.equal(target.name, name);
  assert.equal(target.uuid, id);
};
const query = (sql) => d1("query", id, "--sql", sql)[0].results;
try {
  verifyTarget();
  run("d1", "migrations", "apply", id);
  assert.equal(d1("migrations", "list", id).length, 0);
  query("INSERT INTO \"dojang-core_groups\"(name) VALUES ('Recovery sample')");
  const before = query(
    'SELECT name,public_id,revision FROM "dojang-core_groups"',
  );
  assert.equal(before.length, 1);
  assert.ok(before[0].public_id);
  const { bookmark } = d1("time-travel", "get-bookmark", id);
  assert.ok(bookmark);
  query("UPDATE \"dojang-core_groups\" SET name='Changed',revision=2");
  assert.equal(
    query('SELECT revision FROM "dojang-core_groups"')[0].revision,
    2,
  );
  verifyTarget();
  run("d1", "time-travel", "restore", id, "--bookmark", bookmark, "--force");
  assert.deepEqual(
    query('SELECT name,public_id,revision FROM "dojang-core_groups"'),
    before,
  );
  assert.equal(query("PRAGMA foreign_key_check").length, 0);
  console.log("Verified Time Travel recovery and stable public ID");
} finally {
  verifyTarget();
  run("d1", "delete", id, "--force");
  console.log("Removed disposable rehearsal database");
}
