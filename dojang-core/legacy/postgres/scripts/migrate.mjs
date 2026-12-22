import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
try {
  await sql`select pg_advisory_lock(hashtext('dojang-core-migrations'))`;
  await sql`select set_config('dojang.legacy_timezone', ${process.env.LEGACY_TIMEZONE ?? "UTC"}, false)`;
  await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
} finally {
  await sql.end();
}
