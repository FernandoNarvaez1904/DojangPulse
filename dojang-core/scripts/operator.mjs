import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { ulid } from "ulid";
import { z } from "zod";
import { schoolInput } from "../src/server/services/core.ts";
const [command, env, arg] = process.argv.slice(2);
if (
  env !== "production" ||
  (process.env.DOJANG_ENV !== undefined && process.env.DOJANG_ENV !== env)
)
  throw Error("Explicit production target required");
const db = "a5850bca-3e65-46ba-ad1b-088eb0c1ba90";
const run = (...args) =>
  execFileSync("cf", ["d1", ...args], { encoding: "utf8" });
const identity = JSON.parse(run("get", db));
if (identity.uuid !== db || identity.name !== "jidokwan-dojang")
  throw Error("Wrong D1 target");
if (command === "migrate") {
  console.log(run("migrations", "list", db));
  console.log(run("time-travel", "get-bookmark", db));
  console.log(run("migrations", "apply", db));
  if (JSON.parse(run("migrations", "list", db)).length)
    throw Error("Pending migrations");
  const [result] = JSON.parse(
    run("query", db, "--sql", "PRAGMA foreign_key_check"),
  );
  if (!result.success || result.results.length)
    throw Error("D1 integrity failure");
} else {
  const id = ulid();
  const batch = [];
  if (command === "initialize") {
    const settings = schoolInput.parse(JSON.parse(readFileSync(arg, "utf8")));
    batch.push({
      sql: 'INSERT INTO "dojang-core_school_settings" VALUES(1,?)',
      params: [JSON.stringify(settings)],
    });
  } else if (command === "bootstrap") {
    const email = z.email().parse(arg).toLowerCase();
    batch.push({
      sql: `INSERT INTO "dojang-core_invitation"(id,email,role,token_hash,expires)
SELECT ?,?,'admin',?,unixepoch()*1000+172800000 WHERE EXISTS(SELECT 1 FROM "dojang-core_school_settings")
AND NOT EXISTS(SELECT 1 FROM "dojang-core_user" WHERE instr(','||role||',',',admin,')>0)
AND NOT EXISTS(SELECT 1 FROM "dojang-core_invitation" WHERE role='admin' AND state='pending' AND expires>unixepoch()*1000)`,
      params: [id, email, "bootstrap-" + id],
    });
    batch.push(
      { sql: 'INSERT INTO "dojang-core_write_guard" VALUES(changes())' },
      { sql: 'DELETE FROM "dojang-core_write_guard"' },
    );
    batch.push({
      sql: `INSERT INTO "dojang-core_outbox_event"(id,kind,payload,created_at) VALUES(?,'email.invitation',?,unixepoch()*1000)`,
      params: [id, JSON.stringify({ id })],
    });
  } else throw Error("Unknown command");
  batch.push({
    sql: `INSERT INTO "dojang-core_audit_event"(actor_id,action,record_id,operation_id) VALUES('operator',?,0,?)`,
    params: [command, id],
  });
  const results = JSON.parse(
    run("query", db, "--batch", JSON.stringify(batch)),
  );
  if (results.some((r) => !r.success)) throw Error("Operation failed");
  console.log(command, env, id);
}
