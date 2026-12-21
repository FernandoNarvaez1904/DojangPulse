import { drizzle } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";
import { env } from "../../env.js";
import * as schema from "./schema.js";

export const connection = postgres(env.DATABASE_URL);
export const db = drizzle(connection, { schema });

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
