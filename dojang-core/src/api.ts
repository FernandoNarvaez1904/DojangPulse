import { createServer } from "node:http";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { createRouter, health } from "./server/router.js";

import { RPCHandler } from "@orpc/server/node";
import { env } from "./env.js";
import { sql } from "drizzle-orm";
import type { Database } from "./server/db/index.js";
import { createAuth } from "./server/lib/auth.js";

const origin = new URL(env.BETTER_AUTH_URL).origin;
export function createApi(db: Database) {
  const auth = createAuth(db);
  const router = createRouter(db, auth);
  const handleAuth = toNodeHandler(auth);
  const rpc = new RPCHandler(router);

  return createServer(async (req, res) => {
    try {
      res.setHeader("Cache-Control", "no-store");
      if (req.headers.origin && req.headers.origin !== origin) {
        res.writeHead(403).end();
        return;
      }
      const path = req.url?.split("?")[0];
      if (path === "/health" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(health()));
        return;
      }
      if (path === "/ready" && req.method === "GET") {
        try {
          await db.execute(
            sql`select archived_at from "dojang-core_groups" limit 0`,
          );
          res.writeHead(200).end();
        } catch {
          res.writeHead(503).end();
        }
        return;
      }
      if (path?.startsWith("/auth/")) {
        await handleAuth(req, res);
        return;
      }
      if (path?.startsWith("/rpc/")) {
        const { matched } = await rpc.handle(req, res, {
          prefix: "/rpc",
          context: { headers: fromNodeHeaders(req.headers) },
        });
        if (matched) return;
      }
      res.writeHead(404).end();
    } catch (error) {
      console.error(
        "Request failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}
