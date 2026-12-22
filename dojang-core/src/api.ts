import { RPCHandler } from "@orpc/server/fetch";
import { sql } from "drizzle-orm";
import { createRouter } from "./server/router";
import type { Database } from "./server/db";
import { createAuth } from "./server/lib/auth";
import type { RuntimeConfig } from "./env";

export function createApi(db: Database, config: RuntimeConfig) {
  const auth = createAuth(db, config);
  const rpc = new RPCHandler(createRouter(db, auth));
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(config.BETTER_AUTH_URL).origin)
      return new Response(null, { status: 403 });
    const path = new URL(request.url).pathname;
    if (path === "/ready" && request.method === "GET") {
      await db.all(sql`select archived_at from "dojang-core_groups" limit 0`);
      return new Response(null);
    }
    if (path.startsWith("/auth/")) return auth.handler(request);
    if (path.startsWith("/rpc/")) {
      const { response } = await rpc.handle(request, {
        prefix: "/rpc",
        context: { headers: request.headers },
      });
      if (response) return response;
    }
    return new Response(null, { status: 404 });
  };
}
