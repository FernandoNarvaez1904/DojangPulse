import assert from "node:assert/strict";
import { test } from "node:test";
import { createRouterClient } from "@orpc/server";
import { createRouter } from "../src/server/router.ts";
import {
  operations,
  allowedRoles,
  permitted,
} from "../src/server/api/policy.ts";

// Valid requests must reach the authorization check, even for deep writes.
const school = {
  name: "Demo",
  timezone: "UTC",
  locale: "en",
  currency: "USD",
  precision: 2,
  billingDay: 1,
  graceDays: 0,
  firstMonth: "full",
  receiptPrefix: "R",
  adultAge: 18,
  correctionHours: 1,
  address: "School",
  phone: "123",
};
const id = "a".repeat(32),
  studentId = "JDK-7K3M9X2Q";
function sample(schema, key) {
  if (key === "membership")
    return { plan: "Plan", fee: 1000, start: "2026-01-01" };
  if (key === "url") return "https://example.test/id/" + id;
  if (key === "scores") return [80];
  if (key === "students")
    return [
      {
        membership: sample({}, "membership"),
        rankId: "GUP_10",
        firstName: "Test",
        lastName: "Person",
        birthDate: "2010-01-01",
      },
    ];
  if (key === "studentIds") return [studentId];
  if (key === "config") return school;
  if (key === "period") return "2026-01";
  if (["coachId", "studentId"].includes(key)) return studentId;
  if (key === "marks") return [{ studentId, status: "present" }];
  if (schema.enum) return schema.enum[0];
  if (schema.const !== undefined) return schema.const;
  if (schema.anyOf) return sample(schema.anyOf[0], key);
  if (schema.type === "array") return [id];
  if (schema.type === "boolean") return true;
  if (schema.type === "integer" || schema.type === "number") return 1;
  if (schema.format === "date") return "2026-01-01";
  if (schema.format === "email") return "user@example.com";
  return id;
}
test("Every v1 school procedure rejects a missing session and enforces role or MFA before database work", async () => {
  const contracts = new Map();
  let user;
  const api = createRouterClient(
    createRouter(
      undefined,
      { api: { getSession: async () => (user ? { user } : null) } },
      undefined,
      contracts,
    ),
    { context: { headers: new Headers() } },
  );
  assert.equal(contracts.size, 158);
  assert.ok(
    [...contracts.keys()].every(
      (op) =>
        !/^(audit|tournaments|competitions)\.|^(medical.getAccessHistory|me.getCompetitions)$/.test(
          op,
        ),
    ),
  );
  assert.deepEqual([...contracts.keys()].sort(), [...operations].sort());
  for (const [op, { input }] of contracts) {
    const [domain, operation] = op.split(".");
    const schema = input.toJSONSchema({ io: "input" });
    const request = Object.fromEntries(
      (schema.required ?? []).map((k) => [k, sample(schema.properties[k], k)]),
    );
    if (op === "attendance.scanStudentId") request.studentId = studentId;
    assert.ok(
      input.safeParse(request).success,
      op + " " + input.safeParse(request).error,
    );
    const invoke = () => api[domain][operation](request);
    user = null;
    await assert.rejects(invoke, { code: "UNAUTHORIZED" }, op);
    user = { id: "admin", role: "admin", twoFactorEnabled: false };
    await assert.rejects(invoke, { code: "FORBIDDEN" }, op);
    user = {
      id: "blocked",
      role: "admin",
      twoFactorEnabled: true,
      banned: true,
    };
    await assert.rejects(invoke, { code: "FORBIDDEN" }, op);
    if (
      !["me.getProfile", "me.getPermissions", "me.getStudents"].includes(op)
    ) {
      user = { id: "unassigned", role: "user" };
      await assert.rejects(invoke, { code: "FORBIDDEN" }, op);
    }
    for (const role of allowedRoles[op]) {
      assert.equal(permitted([role], op, new Set(["deny:" + op])), false, op);
    }
  }
});
