import { dehydrate, QueryClient } from "@tanstack/react-query";
import { preparePage } from "../client/prepare-page";
import { isRole, searchSchema } from "../lib/navigation";
import { createRouterClient } from "@orpc/server";
import { getRequest } from "@tanstack/react-start/server";
import { redirect } from "@tanstack/react-router";
import { localDate } from "../lib/format";
import { env } from "cloudflare:workers";
import { runtimeConfig } from "../env";
import { openDatabase } from "./db";
import { createAuth } from "./lib/auth";
import { createRouter } from "./router";

export async function loadPortal() {
  const request = getRequest();
  const db = openDatabase(env.DB);
  const config = runtimeConfig.parse(env);
  const auth = createAuth(db, config);
  const current = await auth.api.getSession({ headers: request.headers });
  if (
    !current ||
    current.user.banned ||
    (current.user.role?.split(",").includes("admin") &&
      !current.user.twoFactorEnabled)
  )
    throw redirect({ to: "/" });
  const { id, name, image } = current.user;
  const session = {
    user: { id, name, image },
    session: { id: current.session.id },
  };
  const client = createRouterClient(createRouter(db, auth, config), {
    context: { headers: request.headers },
  });
  const access = await client.me.getPermissions({});

  const can = (op: string) => access.operations.includes(op);
  const roles = access.roles.filter(isRole);
  const role = roles.length === 1 ? roles[0] : undefined;
  const [school, linked] = await Promise.all([
    can("me.getPortalContext") ? client.me.getPortalContext({}) : undefined,
    (role === "student" || role === "guardian") && can("me.getStudents")
      ? client.me.getStudents({})
      : undefined,
  ]);
  const now = Date.now();
  // Never share a query cache across Worker requests. Only successful reads are serialized.
  const cache = new QueryClient();
  if (role && school) {
    const destination = searchSchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (destination.page === "hoy") {
      destination.page = undefined;
      destination.id = undefined;
      destination.day = undefined;
    }
    const students = linked?.items.filter((s) =>
      role === "student" ? s.self : s.dependent,
    );
    await preparePage({
      cache,
      rpc: client,
      role,
      can,
      destination,
      today: localDate(school.timezone, now),
      student: students?.length === 1 ? students[0] : undefined,
    });
  }
  return {
    session,
    access,
    school,
    linked,
    now,
    queries: JSON.stringify(dehydrate(cache)),
  };
}
