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
  const { id, name } = current.user;
  const session = { user: { id, name }, session: { id: current.session.id } };
  const client = createRouterClient(createRouter(db, auth, config), {
    context: { headers: request.headers },
  });
  const access = await client.me.getPermissions({});
  const page = new URL(request.url).searchParams.get("page");
  const [school, directory] = await Promise.all([
    access.operations.includes("me.getPortalContext")
      ? client.me.getPortalContext({})
      : undefined,
    access.roles.length === 1 &&
    access.roles[0] === "admin" &&
    (!page || page === "alumnos") &&
    access.operations.includes("students.list")
      ? client.students.list({ sort: "asc", sortBy: "name", archived: false })
      : undefined,
  ]);
  const now = Date.now();
  const role = access.roles.length === 1 ? access.roles[0] : undefined;
  const today = school ? localDate(school.timezone, now) : undefined;
  const classInput = { startDate: today, endDate: today, limit: 100 };
  const classes =
    role === "coach" &&
    today &&
    (!page || page === "clases") &&
    !new URL(request.url).searchParams.has("day") &&
    access.operations.includes("me.getClasses")
      ? await client.me.getClasses(classInput)
      : undefined;
  const linked =
    (role === "guardian" || role === "student") &&
    access.operations.includes("me.getStudents")
      ? await client.me.getStudents({})
      : undefined;
  const studentId = linked?.items.find((s) =>
    role === "student" ? s.self : s.dependent,
  )?.studentId;
  const schedule =
    studentId &&
    today &&
    (!page || page === "hoy" || page === "horario") &&
    access.operations.includes("me.getSchedule")
      ? await client.me.getSchedule({ studentId, startDate: today })
      : undefined;
  return {
    session,
    access,
    school,
    directory,
    now,
    classes,
    classInput,
    linked,
    schedule,
    studentId,
    today,
  };
}
