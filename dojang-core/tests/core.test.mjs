import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/server/db/schema.ts";

const origin = "http://localhost:3000";
Object.assign(process.env, {
  // Only for environment validation. The API receives the in-memory Drizzle client.
  DATABASE_URL: "postgres://unused.invalid/test",
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
});

function createTestClient(t) {
  const client = new PGlite();
  t.after(() => client.close());
  const db = drizzle(client, { schema });
  const query = async (parts, ...values) =>
    (await client.sql(parts, ...values)).rows;
  return {
    client,
    db,
    query,
    migrateDb: () => migrate(db, { migrationsFolder: "./drizzle" }),
  };
}

test("PostgreSQL constraints and single-school permissions", async (t) => {
  const { db, query: sql, migrateDb } = createTestClient(t);
  await migrateDb();
  await migrateDb();
  const { createApi } = await import("../src/api.ts");
  const server = createApi(db);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  assert.equal((await fetch(base + "/ready")).status, 200);
  let cookie = "";
  async function post(path, body, expected = 200) {
    const res = await fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json", cookie, origin },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    assert.equal(res.status, expected, path + " " + (result.message ?? ""));
    if (path.startsWith("/auth/") && res.headers.getSetCookie().length)
      cookie = res.headers
        .getSetCookie()
        .map((v) => v.split(";")[0])
        .join("; ");
    return result;
  }
  const creds = {
    email: "teacher@example.com",
    password: randomBytes(20).toString("hex"),
  };
  const { user } = await post("/auth/sign-up/email", {
    name: "Teacher",
    ...creds,
  });
  await post("/auth/sign-in/email", creds);
  const rpc = (path, input = {}, status = 200) =>
    post("/rpc/" + path, { json: input }, status);
  const setRole = (role) =>
    sql`update "dojang-core_user" set role=${role} where id=${user.id}`;
  assert.equal(
    (
      await fetch(base + "/auth/organization/create", {
        method: "POST",
        headers: { cookie, "Content-Type": "application/json" },
        body: "{}",
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await sql`select 1 from information_schema.columns where table_schema='public' and column_name in ('organization_id','active_organization_id')`
    ).length,
    0,
  );
  await rpc("groups/list", {}, 403);
  await setRole("admin");
  await rpc("groups/create", { name: "Junior", organizationId: "other" }, 400);
  await rpc("groups/create", { name: "Junior" });
  const [event] =
    await sql`select actor_id from "dojang-core_audit_event" where action='groups.create'`;
  assert.equal(event.actor_id, user.id);
  await setRole("staff");
  const [group] = (await rpc("groups/list")).json;
  assert.equal(group.name, "Junior");
  await rpc("groups/create", { name: "Senior" }, 403);
  await setRole("user");
  await rpc("groups/list", {}, 403);
  cookie = "";
  await rpc("groups/list", {}, 401);
  const [white] =
    await sql`insert into "dojang-core_ranks"(name) values ('White') returning id`;
  const person = (rankId, coach) =>
    sql`insert into "dojang-core_persons" ("firstName","lastName","birthDate","currentRank","isCoach") values('Sam','Test','2000-01-01',${rankId},${coach}) returning id`;

  const [coach] = await person(white.id, true);
  const [student] = await person(white.id, false);
  const enroll = () =>
    sql`insert into "dojang-core_personGroup" ("personId","groupId") values (${student.id},${group.id})`;
  await enroll();
  await assert.rejects(enroll(), { code: "23505" });
  await sql`update "dojang-core_personGroup" set removed_at=now()`;
  await enroll();
  const session = (id, end) =>
    sql`insert into "dojang-core_classSession"(coach_id,start_time,end_time) values(${id},'2026-01-01 10:00+00',${end}) returning id`;
  await assert.rejects(session(student.id, "2026-01-01 11:00+00"), {
    code: "23514",
  });
  await assert.rejects(session(coach.id, "2026-01-01 09:00+00"), {
    code: "23514",
  });
  const [lesson] = await session(coach.id, "2026-01-01 11:00+00");
  const mark = (status) =>
    sql`insert into "dojang-core_attendance"(session_id,person_id,status) values(${lesson.id},${student.id},${status})`;
  await mark("present");
  await assert.rejects(mark("absent"), { code: "23505" });
  await assert.rejects(
    sql`delete from "dojang-core_ranks" where id=${white.id}`,
    (error) => ["23001", "23503"].includes(error.code),
  );
  assert.equal(
    (await sql`select status from "dojang-core_attendance"`)[0].status,
    "present",
  );
});

test("legacy upgrade preserves records and rejects multiple schools", async (t) => {
  const { client, query: old, migrateDb } = createTestClient(t);
  await client.exec(
    readFileSync("drizzle/0000_baseline.sql", "utf8")
      .replaceAll("dojang-core_", "tkd-core_")
      .replace(/IF to_regclass[^]*?END IF;/, ""),
  );
  await old`insert into "tkd-core_organization"(id,name,slug,created_at) values ('first','First','first',now())`;
  await old`insert into "tkd-core_groups"(name) values ('Legacy')`;
  await client.exec(readFileSync("scripts/rename-tables.sql", "utf8"));
  await old`insert into "dojang-core_organization"(id,name,slug,created_at) values ('second','Second','second',now())`;
  await assert.rejects(migrateDb(), /Multiple schools found/);
  await old`delete from "dojang-core_organization" where id='second'`;
  await migrateDb();
  assert.equal(
    (await old`select name from "dojang-core_groups"`)[0].name,
    "Legacy",
  );
  assert.equal(
    (await old`select id from "legacy_dojang_organization"`)[0].id,
    "first",
  );
  assert.equal(
    (
      await old`select to_regclass('public."dojang-core_organization"') as tbl`
    )[0].tbl,
    null,
  );
});
