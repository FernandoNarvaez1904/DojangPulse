import { accept, acceptInput } from "./server/services/invitations";
import { RPCHandler } from "@orpc/server/fetch";
import { sql } from "drizzle-orm";
import { createRouter } from "./server/router";
import type { Database } from "./server/db";
import { createAuth } from "./server/lib/auth";
import type { RuntimeConfig } from "./env";

export function createApi(db: Database, config: RuntimeConfig) {
  const auth = createAuth(db, config);
  const rpc = new RPCHandler(createRouter(db, auth, config));
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(config.BETTER_AUTH_URL).origin)
      return new Response(null, { status: 403 });
    const path = new URL(request.url).pathname;
    if (path === "/ready" && request.method === "GET") {
      await db.all(
        sql`select s.state, a.revision, r.snapshot from "dojang-core_classSession" s, "dojang-core_attendance" a, "dojang-core_receipt" r limit 0`,
      );
      return new Response(null);
    }
    if (path === "/invite/accept" && request.method === "POST") {
      if (origin !== new URL(config.BETTER_AUTH_URL).origin)
        return new Response(null, { status: 403 });
      try {
        const result = await accept(
          {
            config,
            db,
            userId: "invitation",
            roles: [],
            requestId: crypto.randomUUID(),
          },
          acceptInput.parse(await request.json()),
          request.headers,
        );
        return Response.json(result);
      } catch {
        return Response.json({ error: "INVITATION_FAILED" }, { status: 400 });
      }
    }
    if (path.startsWith("/auth/")) {
      if (
        ![
          "/auth/get-session",
          "/auth/request-password-reset",
          "/auth/reset-password",
          "/auth/two-factor/enable",
          "/auth/two-factor/verify-totp",
          "/auth/two-factor/verify-backup-code",
          "/auth/sign-in/email",
          "/auth/sign-out",
          "/auth/change-password",
          "/auth/revoke-session",
          "/auth/list-sessions",
          "/auth/sign-up/email",
        ].includes(path)
      )
        return new Response(null, { status: 404 });
      return auth.handler(request);
    }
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
