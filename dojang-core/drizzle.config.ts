import { type Config } from "drizzle-kit";

import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile();
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

export default {
  schema: "./src/server/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url,
  },
  tablesFilter: ["dojang-core_*"],
} satisfies Config;
