import { accept, acceptInput } from "./server/services/invitations";
import { RPCHandler } from "@orpc/server/fetch";
import { sql } from "drizzle-orm";
import { authenticate } from "./server/api/session";
import { attendanceStream } from "./server/api/stream";
import { specification, consoleHtml } from "./server/api/docs";
import { ORPCError } from "@orpc/server";
import { createRouter, type Contracts } from "./server/router";
import type { Database } from "./server/db";
import { createAuth } from "./server/lib/auth";
import type { RuntimeConfig } from "./env";

export function createApi(db: Database, config: RuntimeConfig) {
  const auth = createAuth(db, config);
  const contracts: Contracts = new Map();
  const rpc = new RPCHandler(createRouter(db, auth, config, contracts));
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(config.BETTER_AUTH_URL).origin)
      return new Response(null, { status: 403 });
    const path = new URL(request.url).pathname;
    if (path === "/ready" && request.method === "GET") {
      await db.all(
        sql`select s.revision,s.state, a.revision, r.snapshot, f.revision from "dojang-core_classSession" s, "dojang-core_attendance" a, "dojang-core_receipt" r, "dojang-core_attendance_feed" f limit 0`,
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
      const session = () => authenticate(auth, request.headers, db, config);
      if (
        [
          "/rpc/v1/docs",
          "/rpc/v1/openapi.json",
          "/rpc/v1/attendance/stream",
        ].includes(path)
      ) {
        if (request.method !== "GET")
          return new Response(null, { status: 405, headers: { Allow: "GET" } });
        try {
          if (path.endsWith("/stream"))
            return await attendanceStream(request, session);
          if (!(await session()).roles.includes("admin"))
            throw new ORPCError("FORBIDDEN");
          const headers = { "Cache-Control": "private, no-store" };
          return path.endsWith("/docs")
            ? new Response(consoleHtml, {
                headers: {
                  ...headers,
                  "Content-Type": "text/html; charset=utf-8",
                },
              })
            : Response.json(specification(contracts), { headers });
        } catch (e) {
          if (e instanceof ORPCError)
            return new Response(null, { status: e.status });
          throw e;
        }
      }
      if (request.method !== "POST")
        return new Response(null, { status: 405, headers: { Allow: "POST" } });
      const { response } = await rpc.handle(request, {
        prefix: path.startsWith("/rpc/v1/") ? "/rpc/v1" : "/rpc",
        context: { headers: request.headers },
      });
      if (response) return response;
    }
    return new Response(null, { status: 404 });
  };
}
