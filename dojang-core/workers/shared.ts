import type { D1Database } from "@cloudflare/workers-types";
import { openDatabase } from "../src/server/db";
export function background(DB: D1Database) {
  return {
    db: openDatabase(DB),
    userId: "system",
    roles: [],
    requestId: crypto.randomUUID(),
    config: {
      BETTER_AUTH_URL: "",
      BETTER_AUTH_SECRET: "",
      INVITATION_SECRET: "",
    },
  };
}
