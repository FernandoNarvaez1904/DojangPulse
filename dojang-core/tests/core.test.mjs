import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { randomBytes } from "node:crypto";
import { readdirSync } from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { openDatabase } from "../src/server/db/index.ts";
const origin = "http://localhost:3000";
const config = {
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
};

test("D1 constraints and single-school permissions", async (t) => {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      modules: true,
      script: "export default {fetch(){return new Response()}}",
      d1Databases: ["DB"],
      d1Persist: false,
    }),
  );
  t.after(() => mf.dispose());
  const client = await mf.getD1Database("DB");
  for (const file of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    const statements = readFileSync("migrations/" + file, "utf8")
      .split("--> statement-breakpoint")
      .filter((s) => s.trim());
    await client.batch(statements.map((s) => client.prepare(s)));
  }
  const db = openDatabase(client);
  const sql = async (parts, ...values) =>
    (
      await client
        .prepare(parts.join("?"))
        .bind(...values.map((v) => (typeof v === "boolean" ? Number(v) : v)))
        .all()
    ).results;
  const { createApi } = await import("../src/api.ts");
  const api = createApi(db, config);
  const base = origin;
  const fetch = (url, options) => api(new Request(url, options));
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
  await post("/auth/sign-up/email", { name: "Teacher", ...creds }, 400);
  assert.equal((await sql`select count(*) n from "dojang-core_user"`)[0].n, 0);
  const { createAuth } = await import("../src/server/lib/auth.ts");
  const { user } = await createAuth(db, config).api.createUser({
    body: { name: "Teacher", ...creds },
  });
  await post("/auth/sign-in/email", creds);
  const rpc = (path, input = {}, status = 200) =>
    post("/rpc/" + path, { json: input }, status);
  const setRole = (role) =>
    sql`update "dojang-core_user" set role=${role},two_factor_enabled=1 where id=${user.id}`;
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
      await sql`select name from sqlite_master where type='table' and sql like '%organization_id%'`
    ).length,
    0,
  );
  await rpc("groups/list", {}, 403);
  await setRole("admin");
  assert.equal(
    (
      await fetch(base + "/auth/admin/create-user", {
        method: "POST",
        headers: { cookie, origin, "Content-Type": "application/json" },
        body: JSON.stringify({
          ...creds,
          email: "another@example.com",
          name: "Another",
        }),
      })
    ).status,
    404,
  );
  await rpc("groups/create", { name: "Junior", organizationId: "other" }, 400);
  await rpc("groups/create", { name: "Junior" });
  const [event] =
    await sql`select record_id,actor_id from "dojang-core_audit_event" where action='groups.create'`;
  assert.equal(event.actor_id, user.id);
  await assert.rejects(setRole("staff"), /last admin/);
  await sql`INSERT INTO "dojang-core_user"(id,name,email,role) VALUES('second','Admin','admin2@example.com','admin')`;
  await setRole("staff");
  const [group] = (await rpc("groups/list")).json;
  assert.equal(event.record_id, group.id);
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
  await assert.rejects(enroll(), /UNIQUE/);
  await sql`update "dojang-core_personGroup" set removed_at=unixepoch()*1000`;
  await enroll();
  const session = (id, end) =>
    sql`insert into "dojang-core_classSession"(coach_id,start_time,end_time) values(${id},1000,${end}) returning id`;
  await assert.rejects(session(student.id, 1100), /Active instructor/);
  await assert.rejects(session(coach.id, 900), /CHECK/);
  const [lesson] = await session(coach.id, 1100);
  const mark = (status) =>
    sql`insert into "dojang-core_attendance"(session_id,person_id,status) values(${lesson.id},${student.id},${status})`;
  await mark("present");
  await assert.rejects(mark("absent"), /UNIQUE/);
  await assert.rejects(
    sql`delete from "dojang-core_ranks" where id=${white.id}`,
    /FOREIGN KEY/,
  );
  assert.equal(
    (await sql`select status from "dojang-core_attendance"`)[0].status,
    "present",
  );
});

test("school upgrade preserves records and assigns stable random school IDs", async (t) => {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      modules: true,
      script: "export default {fetch(){return new Response()}}",
      d1Databases: ["DB"],
      d1Persist: false,
    }),
  );
  t.after(() => mf.dispose());
  const client = await mf.getD1Database("DB");
  const run = async (sql) => (await client.prepare(sql).all()).results;
  const migrate = (file) =>
    client.batch(
      readFileSync("migrations/" + file, "utf8")
        .split("--> statement-breakpoint")
        .filter((s) => s.trim())
        .map((s) => client.prepare(s)),
    );
  await migrate("0000_single_school.sql");
  await migrate("0001_instructors.sql");
  await run(
    `INSERT INTO "dojang-core_ranks"(name,prevRank,nextRank) VALUES ('White',NULL,'Yellow'),('Yellow','White',NULL)`,
  );
  const insert = `INSERT INTO "dojang-core_persons"(firstName,lastName,birthDate,currentRank,isCoach) VALUES `;
  await run(
    insert +
      `('Coach','Test','1990-01-01',1,1),('Student','Test','2010-01-01',1,0)`,
  );
  await migrate("0002_school.sql");
  await run(insert + `('Assistant','Test','1990-01-01',1,1)`);
  const ids = () =>
    run(`SELECT student_id FROM "dojang-core_registration" ORDER BY person_id`);
  const initial = await ids();
  assert.equal(new Set(initial.map((r) => r.student_id)).size, 3);
  for (const r of initial)
    assert.match(r.student_id, /^JDK-[0-9A-HJKMNP-TV-Z]{8}$/);
  await assert.rejects(
    run(`UPDATE "dojang-core_registration" SET student_id='JDK-11111111'`),
    /Permanent/,
  );
  assert.deepEqual(
    await run(
      `SELECT prevRankId,nextRankId FROM "dojang-core_ranks" ORDER BY id`,
    ),
    [
      { prevRankId: null, nextRankId: 2 },
      { prevRankId: 1, nextRankId: null },
    ],
  );
  const promote = (success) =>
    run(
      `INSERT INTO "dojang-core_rankPromotion"(fromRank,toRank,coachId,studentId,success) VALUES(1,2,1,2,${success})`,
    );
  const rank = async () =>
    (await run(`SELECT currentRank FROM "dojang-core_persons" WHERE id=2`))[0]
      .currentRank;
  await promote(0);
  assert.equal(await rank(), 1);
  await promote(1);
  assert.equal(await rank(), 2);
  await assert.rejects(promote(1), /Invalid promotion/);
  await run(`INSERT INTO "dojang-core_groups"(name) VALUES('Kids')`);
  await run(
    `INSERT INTO "dojang-core_personGroup"(personId,groupId) VALUES(2,1)`,
  );
  await run(
    `INSERT INTO "dojang-core_schedule"(coach_id,group_id,weekday,start_minute,duration_minutes,timezone,starts_on) VALUES(1,1,1,900,60,'America/Managua','2026-01-01')`,
  );
  await run(
    `INSERT INTO "dojang-core_classSession"(schedule_id,coach_id,start_time,end_time) VALUES(1,1,100,200)`,
  );
  const assign = (id) =>
    run(
      `INSERT INTO "dojang-core_classInstructor"(session_id,coach_id) VALUES(1,${id})`,
    );
  await assert.rejects(assign(2), /Active instructor/);
  await assign(3);
  await run(
    `INSERT INTO "dojang-core_membership"(person_id,plan,monthly_fee_minor,currency,starts_on) VALUES(2,'Kids',5000,'NIO','2026-01-01')`,
  );
  await run(
    `INSERT INTO "dojang-core_fee"(membership_id,period,due_on,amount_minor) VALUES(1,'2026-01','2026-01-05',5000)`,
  );
  const pay = (n) =>
    run(
      `INSERT INTO "dojang-core_payment"(fee_id,amount_minor,method) VALUES(1,${n},'cash')`,
    );
  await pay(2000);
  await assert.rejects(pay(3001), /Overpayment/);
  await pay(3000);
  assert.equal(
    (
      await run(
        `SELECT * FROM "dojang-core_audit_event" WHERE action='payment.insert'`,
      )
    ).length,
    2,
  );
  await run(
    `INSERT INTO "dojang-core_attendance"(session_id,person_id,status) VALUES(1,2,'present')`,
  );
  await migrate("0003_00_history_guards.sql");
  await migrate("0003_operations.sql");
  await migrate("0004_admin_mfa.sql");
  await migrate("0005_permanent_public_ids.sql");
  await assert.rejects(
    run('UPDATE "dojang-core_payment" SET amount_minor=2'),
    /Immutable payment/,
  );
  await assert.rejects(
    run('UPDATE "dojang-core_rankPromotion" SET success=0'),
    /Final examination/,
  );
  await assert.rejects(
    run('UPDATE "dojang-core_fee" SET amount_minor=2'),
    /Paid fee locked/,
  );
  await assert.rejects(
    run('UPDATE "dojang-core_payment" SET public_id=NULL'),
    /Immutable public identifier/,
  );

  assert.equal(
    (await run('SELECT outstanding FROM "dojang-core_balance"'))[0].outstanding,
    0,
  );
  assert.equal(
    (await run('SELECT count(*) n FROM "dojang-core_class_roster"'))[0].n,
    1,
  );
  assert.deepEqual(await ids(), initial);
  assert.deepEqual(await run("PRAGMA foreign_key_check"), []);
});
