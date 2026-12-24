import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { digest, fail, rows, z, type Context } from "../services/core";
import type { Operation } from "./policy";
import { publicId } from "../services/identity";
import { ack, generated } from "./dto";

type Data = Record<string, unknown>;
const tables: Record<string, string> = {
  currentRank: "ranks",
  prevRankId: "ranks",
  nextRankId: "ranks",
  fromRank: "ranks",
  toRank: "ranks",
  rankId: "ranks",
  from: "ranks",
  to: "ranks",
  groupId: "groups",
  scheduleId: "schedule",
  membershipId: "membership",
  requirementId: "rankRequirement",
  tournamentId: "tournament",
  feeId: "fee",
  studentId: "registration",
  coachId: "registration",
};
const flags = new Set([
  "success",
  "overdue",
  "guardian",
  "emergency",
  "banned",
  "corrected",
  "repeatable",
  "paused",
  "isTimeRequired",
]);
// Gather references across the entire page, including nested version snapshots.
export async function publicRows(c: Context, raw: Data[], op: Operation) {
  const pending = new Map<string, { row: Data; key: string; id: number }[]>();
  function map(record: Data) {
    const row: Data = {};
    for (const [column, value] of Object.entries(record)) {
      const key =
        column === "personId" || column === "person_id"
          ? "studentId"
          : column.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
      if (key === "id" && typeof value === "number") continue;
      if (key === "publicId") {
        row.id = value;
        continue;
      }
      if (key === "snapshot" && op === "audit.getVersions") {
        row.snapshot = map(JSON.parse(String(value)));
        continue;
      }
      if (
        key === "subject" &&
        op !== "audit.getVersions" &&
        /^(?:[a-zA-Z]+-)?[0-9]+$/.test(String(value)) &&
        !publicId.safeParse(value).success &&
        !String(value).startsWith("JDK-")
      ) {
        row.subject = null;
        continue;
      }
      if (Array.isArray(value)) {
        row[key] = value.map((v) =>
          typeof v === "object" && v !== null ? map(v) : v,
        );
        continue;
      }
      const table = tables[key];
      if (table && typeof value === "number") {
        const list = pending.get(table) ?? [];
        list.push({ row, key, id: value });
        pending.set(table, list);
      } else
        row[key] =
          flags.has(key) && typeof value === "number" ? !!value : value;
    }
    return row;
  }
  const data = raw.map(map);
  for (const [table, refs] of pending) {
    const [id, code] =
      table === "registration"
        ? ["person_id", "student_id"]
        : ["id", "public_id"];
    const keys = await rows(
      c,
      `SELECT ${id} AS id,${code} AS code FROM @${table} WHERE ${id} IN (SELECT value FROM json_each(?))`,
      JSON.stringify([...new Set(refs.map((r) => r.id))]),
    );
    const byId = new Map(keys.map((r) => [r.id, r.code]));
    for (const ref of refs) ref.row[ref.key] = byId.get(ref.id);
  }
  return data;
}
function scope(c: Context, op: Operation, { cursor, limit, ...filter }: Data) {
  return digest(JSON.stringify([c.userId, op, filter]));
}
export async function position(c: Context, op: Operation, input: Data) {
  if (!input.cursor) return 0;
  try {
    const raw = await symmetricDecrypt({
      key: c.config.BETTER_AUTH_SECRET,
      data: String(input.cursor),
    });
    const [bound, index] = JSON.parse(raw);
    if (
      bound === (await scope(c, op, input)) &&
      Number.isSafeInteger(index) &&
      index > 0
    )
      return Number(index);
  } catch {
    /* Malformed cursor or previous deployment key. */
  }
  return fail("BAD_REQUEST");
}
export async function project(
  c: Context,
  op: Operation,
  input: Data,
  output: z.ZodType,
  result: unknown,
) {
  if (output === ack) return { ok: true };
  const items = Array.isArray(result) ? result : [result];
  if (output === generated && !items.length) return null;
  if (output instanceof z.ZodObject && "items" in output.shape) {
    const limit = Number(input.limit ?? items.length);
    let nextCursor: string | null = null;
    if (items.length > limit) {
      const index =
        input.sort !== undefined ||
        op === "accounts.list" ||
        op === "audit.getVersions"
          ? (c.position ?? 0) + limit
          : items[limit - 1].id;
      if (!Number.isSafeInteger(index))
        throw new Error("Missing pagination key");
      nextCursor = await symmetricEncrypt({
        key: c.config.BETTER_AUTH_SECRET,
        data: JSON.stringify([await scope(c, op, input), index]),
      });
    }
    return {
      items: await publicRows(c, items.slice(0, limit), op),
      nextCursor,
    };
  }
  return (await publicRows(c, items, op))[0];
}
