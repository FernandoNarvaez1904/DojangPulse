import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, twoFactor } from "better-auth/plugins";
import type { RuntimeConfig } from "../../env.js";
import type { Database } from "../db/index.js";

export const createAuth = (db: Database, env: RuntimeConfig) =>
  betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite" }),
    disabledPaths: ["/admin/create-user"],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        await db.$client
          .prepare(
            `INSERT INTO "dojang-core_outbox_event"(id,kind,payload,created_at) SELECT ?,'email.password-recovery',json_object('id',id),? FROM "dojang-core_verification" WHERE identifier=? AND value=?`,
          )
          .bind(
            crypto.randomUUID(),
            Date.now(),
            "reset-password:" + token,
            user.id,
          )
          .run();
      },
    },
    plugins: [admin(), twoFactor({ issuer: "Dojang Core" })],
  });

export type Auth = ReturnType<typeof createAuth>;
