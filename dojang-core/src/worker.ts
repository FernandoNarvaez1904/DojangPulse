import start from "@tanstack/react-start/server-entry";
import { runtimeConfig } from "./env";
import { openDatabase } from "./server/db";
import { createApi } from "./api";
import { health } from "./server/router";
export default {
  async fetch(
    request: Request,
    bindings: { DB: Parameters<typeof openDatabase>[0] },
  ) {
    const path = new URL(request.url).pathname;
    if (path === "/health" && request.method === "GET")
      return Response.json(health());
    if (
      !path.startsWith("/auth/") &&
      !path.startsWith("/rpc/") &&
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
      const response = await createApi(db, config.data)(request);
      response.headers.set("Cache-Control", "no-store");
      return response;
    } catch (error) {
      console.error(
        "API request failed",
        error instanceof Error ? error.name : "Unknown",
      );
      return unavailable();
    }
  },
};
