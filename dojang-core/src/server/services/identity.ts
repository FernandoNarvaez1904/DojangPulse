import { fail, rows, type Context, z } from "./core";
export const publicId = z
  .string()
  .regex(/^(?:[0-7][0-9A-HJKMNP-TV-Z]{25}|[a-f0-9]{32})$/);
export type Entity =
  | "groups"
  | "ranks"
  | "rankRequirement"
  | "membership"
  | "fee"
  | "payment"
  | "contacts"
  | "schedule";
export async function resolveMany(c: Context, table: Entity, keys: string[]) {
  const identifier = table === "ranks" ? "code" : "public_id";
  const records = await rows(
    c,
    `SELECT id,${identifier} AS public_id FROM @${table} WHERE ${identifier} IN (SELECT value FROM json_each(?))`,
    JSON.stringify(keys),
  );
  const values = new Map(records.map((r) => [r.public_id, Number(r.id)]));
  return keys.map((k) => values.get(k) ?? fail("NOT_FOUND"));
}
export async function resolveId(c: Context, table: Entity, key: string) {
  return (await resolveMany(c, table, [key]))[0]!;
}
