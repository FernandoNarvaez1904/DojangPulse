import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, openAPI } from "better-auth/plugins";
import type { RuntimeConfig } from "../../env.js";
import type { Database } from "../db/index.js";

export const createAuth = (db: Database, env: RuntimeConfig) =>
  betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite" }),
    disabledPaths: ["/admin/create-user"],
    emailAndPassword: { enabled: true, disableSignUp: true },
    plugins: [admin(), openAPI()],
  });

export type Auth = ReturnType<typeof createAuth>;
