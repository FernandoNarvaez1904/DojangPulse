import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { createRouterClient } from "@orpc/server";
import { openDatabase } from "../src/server/db/index.ts";
import { createRouter } from "../src/server/router.ts";

test("D1 benchmark for 1,000 students and a 50-person class", async (t) => {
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
    await client.batch(
      readFileSync("migrations/" + file, "utf8")
        .split("--> statement-breakpoint")
        .filter((q) => q.trim())
        .map((q) => client.prepare(q)),
    );
  }
  const seed = [
    "INSERT INTO @persons(firstName,lastName,birthDate,currentRank,isCoach) VALUES('Demo','Coach','1990-01-01',1,1)",
    "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<1000) INSERT INTO @persons(firstName,lastName,birthDate,currentRank) SELECT 'Student',x,'2010-01-01',1 FROM n",
    "INSERT INTO @membership(public_id,person_id,plan,monthly_fee_minor,currency,starts_on) SELECT initial_membership,id,'Regular',3500,'USD','2025-01-01' FROM @persons WHERE isCoach=0 ORDER BY id",
    "INSERT INTO @classSession(coach_id,start_time,end_time,state) VALUES(1,1000,2000,'active')",
    "INSERT INTO @class_roster(session_id,person_id) SELECT 1,id FROM @persons WHERE isCoach=0 ORDER BY id LIMIT 50",
    "SELECT public_id FROM @classSession",
  ];
  const result = await client.batch(
    seed.map((sql) =>
      client.prepare(sql.replace(/@(\w+)/g, '"dojang-core_$1"')),
    ),
  );
  const classId = result.at(-1).results[0].public_id;
  const api = createRouterClient(
    createRouter(
      openDatabase(client),
      {
        api: {
          getSession: async () => ({
            user: { role: "admin", id: "admin", twoFactorEnabled: true },
          }),
        },
      },
      {
        INVITATION_SECRET: crypto.randomUUID(),
        BETTER_AUTH_SECRET: crypto.randomUUID(),
      },
    ),
    { context: { headers: new Headers() } },
  );
  const first = await api.students.list({ limit: 100 });
  assert.equal(first.items.length, 100);
  assert.ok(first.nextCursor);
  await assert.rejects(
    api.students.list({ search: "Student", cursor: first.nextCursor }),
    { code: "BAD_REQUEST" },
  );
  for (const [label, run, expected] of [
    [
      "students.list",
      () => api.students.list({ limit: 100, cursor: first.nextCursor }),
      100,
    ],
    ["students.search", () => api.students.list({ search: "Student 1000" }), 1],
    ["attendance.getRoster", () => api.attendance.getRoster({ classId }), 50],
  ]) {
    await run();
    const samples = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      const page = await run();
      samples.push(performance.now() - start);
      assert.equal(page.items.length, expected);
      assert.ok(
        page.items.every(
          (row) => row.studentId.startsWith("JDK-") && !("id" in row),
        ),
      );
    }
    samples.sort((a, b) => a - b);
    t.diagnostic(
      label +
        " median " +
        samples[9].toFixed(1) +
        " ms, p95 " +
        samples[18].toFixed(1) +
        " ms",
    );
    // Broad regression guard for shared CI runners. This measures the router and local D1 only.
    assert.ok(samples[18] < 500, label + " p95 exceeded 500 ms");
  }
});
