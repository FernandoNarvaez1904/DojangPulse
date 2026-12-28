import type { R2Bucket } from "@cloudflare/workers-types";
import { createAuth } from "./server/lib/auth";
import { ORPCError } from "@orpc/server";
import start from "@tanstack/react-start/server-entry";
import { runtimeConfig } from "./env";
import { openDatabase } from "./server/db";
import { createApi } from "./api";
import { health } from "./server/router";
const app = {
  async fetch(
    request: Request,
    bindings: {
      PRIVATE_FILES: R2Bucket;
      BUILD_SHA: string;
      DB: Parameters<typeof openDatabase>[0];
    },
  ) {
    const path = new URL(request.url).pathname;
    if (path === "/version") return Response.json({ sha: bindings.BUILD_SHA });
    if (path === "/health" && request.method === "GET")
      return Response.json(health());
    if (
      !path.startsWith("/auth/") &&
      !path.startsWith("/rpc/") &&
      !path.startsWith("/id/") &&
      !path.startsWith("/files/") &&
      path !== "/invite/accept" &&
      path !== "/ready"
    )
      return start.fetch(request);
    const unavailable = () =>
      Response.json(
        { message: "Servicio no disponible" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    const config = runtimeConfig.safeParse(bindings);
    if (!config.success) return unavailable();
    const db = openDatabase(bindings.DB);
    try {
      if (path.startsWith("/id/"))
        return await (
          await import("./server/services/public-card")
        ).publicCard(db, request, bindings.PRIVATE_FILES);
      const ratePath = path.replace(/^\/rpc\/v1\//, "/rpc/");
      if (
        request.method === "POST" &&
        [
          "/auth/sign-in/email",
          "/invite/accept",
          "/auth/request-password-reset",
          "/auth/reset-password",
          "/auth/two-factor/enable",
          "/auth/two-factor/verify-totp",
          "/auth/two-factor/verify-backup-code",
        ].includes(ratePath)
      ) {
        const ip = request.headers.get("CF-Connecting-IP") ?? "local";
        const { digest } = await import("./server/services/core");
        const bucket = await digest(
          ip + ratePath + Math.floor(Date.now() / 60000),
        );
        const row = await bindings.DB.prepare(
          `INSERT INTO "dojang-core_rate_limit" VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET total=total+1 RETURNING total`,
        )
          .bind(bucket, Date.now() + 120000)
          .first<{ total: number }>();
        if (!row || row.total > 30)
          return new Response(null, {
            status: 429,
            headers: { "Retry-After": "60" },
          });
      }
      if (path.startsWith("/files/")) {
        if (
          request.method !== "GET" &&
          request.headers.get("origin") !==
            new URL(config.data.BETTER_AUTH_URL).origin
        )
          return new Response(null, { status: 403 });
        const session = await createAuth(db, config.data).api.getSession({
          headers: request.headers,
        });
        if (
          !session ||
          session.user.banned ||
          (session.user.role?.split(",").includes("admin") &&
            !session.user.twoFactorEnabled)
        )
          return new Response(null, { status: 401 });
        const { serve } = await import("./server/services/files");
        return await serve(
          {
            db,
            config: config.data,
            requestId: crypto.randomUUID(),
            roles: session.user.role?.split(",") ?? [],
            userId: session.user.id,
          },
          bindings.PRIVATE_FILES,
          request,
        );
      }
      const response = await createApi(db, config.data)(request);
      response.headers.set("Cache-Control", "no-store");
      return response;
    } catch (error) {
      if (error instanceof ORPCError)
        return new Response(null, { status: error.status });
      console.error(
        "API request failed",
        error instanceof Error ? error.name : "Unknown",
      );
      return unavailable();
    }
  },
};

export default {
  async fetch(request: Request, env: Parameters<typeof app.fetch>[1]) {
    const size = Number(request.headers.get("content-length") ?? 0);
    if (size > 2000000) return new Response(null, { status: 413 });
    const response = await app.fetch(request, env);
    const out = new Response(response.body, response);
    out.headers.set("X-Content-Type-Options", "nosniff");
    out.headers.set("Referrer-Policy", "no-referrer");
    out.headers.set(
      "Content-Security-Policy",
      "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    return out;
  },
};
