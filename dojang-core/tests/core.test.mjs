import { getTableConfig, SQLiteTable } from "drizzle-orm/sqlite-core";
import { is } from "drizzle-orm";
import * as schema from "../src/server/db/schema.ts";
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
  INVITATION_SECRET: randomBytes(32).toString("hex"),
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
  const tables = Object.values(schema)
    .filter((v) => is(v, SQLiteTable))
    .map(getTableConfig);
  const actual = await client
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'dojang-core_%' ORDER BY name",
    )
    .all();
  assert.deepEqual(
    tables.map((t) => t.name).sort(),
    actual.results.map((r) => r.name),
  );
  for (const table of tables) {
    const columns = await client
      .prepare('PRAGMA table_info("' + table.name + '")')
      .all();
    assert.deepEqual(
      table.columns
        .map((c) => c.name + ":" + c.getSQLType().toLowerCase())
        .sort(),
      columns.results.map((c) => c.name + ":" + c.type.toLowerCase()).sort(),
      table.name,
    );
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
  const docs = (name) =>
    fetch(base + "/rpc/v1/" + name, { headers: { cookie } });
  assert.equal((await docs("docs")).status, 401);
  assert.equal((await docs("openapi.json")).status, 401);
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
  assert.equal((await docs("docs")).status, 403);
  await sql`update "dojang-core_user" set role='admin',two_factor_enabled=0 where id=${user.id}`;
  assert.equal((await docs("openapi.json")).status, 403);
  await setRole("admin");
  const spec = await (await docs("openapi.json")).json();
  assert.equal(spec.openapi, "3.1.0");
  assert.match(await (await docs("docs")).text(), /Send POST request/);
  const { operations } = await import("../src/server/api/policy.ts");
  const paths = Object.entries(spec.paths).filter(([, v]) => v.post);
  assert.deepEqual(
    paths.map(([, v]) => v.post.operationId).sort(),
    [...operations].sort(),
  );
  for (const [path, { post }] of paths) {
    assert.equal(path, "/rpc/v1/" + post.operationId.replace(".", "/"));
    assert.ok(
      post.requestBody.content["application/json"].schema.properties.json,
    );
    assert.ok(
      post.responses["200"].content["application/json"].schema.properties.json,
    );
  }
  await rpc("v1/groups/get", { id: 1 }, 400);
  await rpc("v1/students/list", { after: 1 }, 400);
  await rpc("v1/attendance/getRoster", { classId: "123" }, 400);
  assert.equal((await docs("attendance/stream?classId=1")).status, 400);
  await rpc("v1/groups/list", { cursor: "invalid" }, 400);
  assert.deepEqual((await rpc("v1/groups/list")).json, {
    items: [],
    nextCursor: null,
  });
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

  await assert.rejects(setRole("staff"), /last admin/);
  await sql`INSERT INTO "dojang-core_user"(id,name,email,role) VALUES('second','Admin','admin2@example.com','admin')`;
  const permission = {
    userId: user.id,
    permission: "milestones.list",
    reason: "Training",
  };
  const [publicGroup] = (await rpc("groups/list")).json.items;
  const [group] =
    await sql`select id,name from "dojang-core_groups" where public_id=${publicGroup.id}`;
  assert.equal(publicGroup.name, group.name);
  assert.equal(typeof publicGroup.id, "string");

  assert.equal(group.name, "Junior");
  await setRole("staff");
  await rpc("groups/list", {}, 403);
  await rpc("students/list", {}, 403);
  await setRole("guardian");
  await rpc("groups/create", { name: "Senior" }, 403);
  await rpc("v1/accounts/revokePermission", permission, 403);
  const adminSession = await import("../src/server/router.ts");
  const { createRouterClient } = await import("@orpc/server");
  const admin = createRouterClient(
    adminSession.createRouter(
      db,
      {
        api: {
          getSession: async () => ({
            user: { id: "second", role: "admin", twoFactorEnabled: true },
          }),
        },
      },
      config,
    ),
    { context: { headers: new Headers() } },
  );
  await admin.accounts.revokePermission(permission);
  assert.equal(
    (
      await sql`select permission from "dojang-core_permission_grant" where user_id=${user.id}`
    )[0].permission,
    "deny:milestones.list",
  );
  await rpc("v1/milestones/list", {}, 403);
  await rpc("milestones/list", {}, 403);
  assert.ok(
    !(await rpc("v1/me/getPermissions")).json.operations.includes(
      "milestones.list",
    ),
  );
  await admin.accounts.grantPermission(permission);
  await rpc("v1/milestones/list");
  assert.ok(
    (await rpc("v1/me/getPermissions")).json.operations.includes(
      "milestones.list",
    ),
  );
  await assert.rejects(
    admin.accounts.revokePermission({ ...permission, userId: "second" }),
  );
  await rpc("v1/medical/get", { studentId: "JDK-7K3M9X2Q" }, 403);
  await assert.rejects(
    admin.accounts.invite({
      role: "staff",
      email: "retired@example.test",
      verified: true,
    }),
    { code: "BAD_REQUEST" },
  );
  await setRole("admin");
  await sql`insert into "dojang-core_groups"(name) values('Extra')`;
  const firstPage = (await rpc("v1/groups/list", { limit: 1 })).json;
  assert.deepEqual(firstPage.items, [publicGroup]);
  const cursor = firstPage.nextCursor;
  assert.ok(cursor && !/^\d+$/.test(cursor));
  const lastPage = (await rpc("v1/groups/list", { cursor })).json;
  assert.equal(lastPage.items[0].name, "Extra");
  assert.equal(lastPage.nextCursor, null);
  await rpc("v1/ranks/list", { cursor }, 400);
  await assert.rejects(admin.groups.list({ cursor }), { code: "BAD_REQUEST" });
  await rpc("v1/groups/list", { cursor: cursor.slice(2) }, 400);
  await sql`insert into "dojang-core_user"(id,name,email,role) values('temporary','Demo','temporary@example.test','guardian')`;
  await admin.accounts.revokeRole({
    id: "temporary",
    role: "guardian",
    reason: "Assignment ended",
  });
  assert.equal(
    (
      await sql`select count(*) n from "dojang-core_permission_grant" where user_id='temporary'`
    )[0].n,
    0,
  );

  await setRole("user");
  await rpc("groups/list", {}, 403);
  cookie = "";
  await rpc("groups/list", {}, 401);
  const [white] =
    await sql`select id from "dojang-core_ranks" where code='GUP_10'`;
  await assert.rejects(
    sql`insert into "dojang-core_ranks"(name) values ('New')`,
    /Immutable Taekwondo rank/,
  );
  await assert.rejects(
    sql`update "dojang-core_ranks" set name='New' where code='GUP_10'`,
    /Immutable Taekwondo rank/,
  );
  const person = (rankId) =>
    sql`insert into "dojang-core_persons" ("firstName","lastName","birthDate","currentRank") values('Sam','Test','2000-01-01',${rankId}) returning id`;

  const [student] = await person(white.id);
  const [card] =
    await sql`SELECT card_token FROM "dojang-core_persons" WHERE id=${student.id}`;
  assert.match(card.card_token, /^[a-f0-9]{32}$/);
  const enroll = () =>
    sql`insert into "dojang-core_personGroup" ("personId","groupId") values (${student.id},${group.id})`;
  await enroll();
  await assert.rejects(enroll(), /UNIQUE/);
  await sql`update "dojang-core_personGroup" set removed_at=unixepoch()*1000`;
  await enroll();
  const session = (end) =>
    sql`insert into "dojang-core_classSession"(start_time,end_time) values(1000,${end}) returning id`;
  await assert.rejects(session(900), /CHECK/);
  const [lesson] = await session(1100);
  const [later] =
    await sql`INSERT INTO "dojang-core_classSession"(start_time,end_time) VALUES(1100,1200) RETURNING id`;
  await sql`INSERT INTO "dojang-core_classSessionGroup"(session_id,group_id) VALUES(${lesson.id},${group.id}),(${later.id},${group.id})`;
  await assert.rejects(
    sql`UPDATE "dojang-core_classSession" SET start_time=1099 WHERE id=${later.id}`,
    /reschedule overlap/,
  );
  const mark = (status) =>
    sql`insert into "dojang-core_attendance"(session_id,person_id,status) values(${lesson.id},${student.id},${status})`;
  await mark("present");
  await assert.rejects(mark("absent"), /UNIQUE/);
  await assert.rejects(
    sql`delete from "dojang-core_ranks" where id=${white.id}`,
    /Immutable Taekwondo rank/,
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
  await run(
    `INSERT INTO "dojang-core_tournament"(name,date) VALUES('Winter','2026-01-01')`,
  );
  await run(
    `INSERT INTO "dojang-core_competitionResult"(tournament_id,person_id,category) VALUES(1,2,'Junior')`,
  );
  await run(
    `INSERT INTO "dojang-core_user"(id,name,email,role) VALUES('office','Office','office@example.test','staff')`,
  );
  await run(
    `INSERT INTO "dojang-core_permission_grant" VALUES('office','deny:tournaments.get'),('office','deny:competitions.recordResult'),('office','deny:me.getCompetitions'),('office','deny:contacts.get')`,
  );
  await run(
    `INSERT INTO "dojang-core_user"(id,name,email,role) VALUES('mixed','Mixed','mixed@example.test','guardian,staff,coach')`,
  );
  await run(
    `INSERT INTO "dojang-core_invitation"(id,email,role,token_hash,expires) VALUES('old','old@example.test','staff','old',123)`,
  );
  for (const file of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql") && f >= "0006")
    .sort()) {
    if (file.startsWith("0020_")) {
      await run(
        `INSERT INTO "dojang-core_medical"(person_id,allergies) VALUES(2,'Test')`,
      );
      await migrate(file);
      assert.deepEqual(
        await run(
          `SELECT allergies FROM "dojang-core_medical" WHERE person_id=2`,
        ),
        [{ allergies: "Test" }],
      );
      assert.deepEqual(
        await run(
          `SELECT id FROM "dojang-core_persons" WHERE id NOT IN (SELECT person_id FROM "dojang-core_medical")`,
        ),
        [],
      );
      continue;
    }
    if (file.startsWith("0018_")) {
      await run(
        `INSERT INTO "dojang-core_examination"(public_id,name,date) VALUES('legacy','Legacy','2025-02-01')`,
      );
      await run(
        `INSERT INTO "dojang-core_exam_candidate"(exam_id,student_id,from_rank,to_rank) SELECT 'legacy',2,source,target FROM "dojang-core_rank_path" LIMIT 1`,
      );
      await run(
        `INSERT INTO "dojang-core_examiner" VALUES('legacy',1),('legacy',3)`,
      );
      await run(
        `INSERT INTO "dojang-core_exam_grade"(exam_id,student_id,coach_id,scores,weighted) VALUES('legacy',2,1,'[80]',8000),('legacy',2,3,'[90]',9000)`,
      );
      await migrate(file);
      assert.deepEqual(
        await run(
          'SELECT weighted FROM "dojang-core_exam_grade" ORDER BY weighted',
        ),
        [{ weighted: 8000 }, { weighted: 9000 }],
      );
      assert.deepEqual(
        await run(
          "SELECT name FROM sqlite_schema WHERE lower(sql) LIKE '%coach%' OR lower(sql) LIKE '%instructor%' OR lower(sql) LIKE '%examiner%'",
        ),
        [],
      );
      continue;
    }
    if (file.startsWith("0017_")) {
      const identities =
        'SELECT p.id,p.card_token,p.public_id,r.student_id FROM "dojang-core_persons" p LEFT JOIN "dojang-core_registration" r ON r.person_id=p.id ORDER BY p.id';
      const before = await run(identities);
      await run(
        "INSERT INTO \"dojang-core_school_settings\" VALUES(1,json_object('name','School','currency','USD','billingDay',1,'adultAge',18))",
      );
      await migrate(file);
      assert.deepEqual(await run(identities), before);
      const [settings] = await run(
        'SELECT config FROM "dojang-core_school_settings"',
      );
      assert.deepEqual(JSON.parse(settings.config), {
        name: "School",
        adultAge: 18,
      });
      assert.deepEqual(
        await run(
          "SELECT name FROM sqlite_schema WHERE name IN ('dojang-core_membership','dojang-core_payment','dojang-core_receipt','dojang-core_fee','dojang-core_balance')",
        ),
        [],
      );
      assert.deepEqual(await run("PRAGMA foreign_key_check"), []);
      continue;
    }
    if (!file.startsWith("0013_")) {
      await migrate(file);
      continue;
    }
    const legacy =
      'SELECT id,public_id FROM "dojang-core_ranks" WHERE id IN (1,2) ORDER BY id';
    const before = await run(legacy);
    await run(`UPDATE "dojang-core_ranks" SET name='Unknown belt' WHERE id=2`);
    await assert.rejects(migrate(file), /business_conflict|CHECK/i);
    await run(`UPDATE "dojang-core_ranks" SET name='Blanco' WHERE id=2`);
    await assert.rejects(migrate(file), /UNIQUE/i);
    await run(`UPDATE "dojang-core_ranks" SET name='Yellow' WHERE id=2`);
    await migrate(file);
    assert.deepEqual(await run(legacy), before);
    assert.deepEqual(
      await run(
        'SELECT code FROM "dojang-core_ranks" WHERE id IN (1,2) ORDER BY id',
      ),
      [{ code: "GUP_10" }, { code: "GUP_8" }],
    );
  }
  assert.deepEqual(
    await run(
      `SELECT role FROM "dojang-core_user" WHERE id IN ('mixed','office') ORDER BY id`,
    ),
    [{ role: "guardian" }, { role: "user" }],
  );
  assert.deepEqual(
    await run(`SELECT state FROM "dojang-core_invitation" WHERE id='old'`),
    [{ state: "revoked" }],
  );
  assert.deepEqual(
    await run(
      `SELECT permission FROM "dojang-core_permission_grant" WHERE user_id='office'`,
    ),
    [{ permission: "deny:contacts.get" }],
  );
  assert.deepEqual(
    await run(
      "SELECT name FROM sqlite_schema WHERE name IN ('dojang-core_audit_event','dojang-core_audit_context','dojang-core_entity_version','dojang-core_tournament','dojang-core_competitionResult') OR (type='trigger' AND (sql LIKE '%dojang-core_audit_%' OR sql LIKE '%dojang-core_entity_version%'))",
    ),
    [],
  );
  await assert.rejects(
    run('UPDATE "dojang-core_rankPromotion" SET success=0'),
    /Final examination/,
  );
  assert.equal(
    (await run('SELECT count(*) n FROM "dojang-core_class_roster"'))[0].n,
    1,
  );
  assert.deepEqual(await ids(), initial);
  assert.deepEqual(await run("PRAGMA foreign_key_check"), []);
});
