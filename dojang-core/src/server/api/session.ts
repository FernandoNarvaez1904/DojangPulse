import { ORPCError } from "@orpc/server";
import type { Auth } from "../lib/auth";
import type { Context } from "../services/core";
export async function authenticate(
  auth: Auth,
  headers: Headers,
  db: Context["db"],
  config: Context["config"],
): Promise<Context> {
  const session = await auth.api.getSession({ headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  const { user } = session;
  const roles = (user.role?.split(",") ?? []).filter((r) => r !== "staff");
  if (!roles.length) roles.push("user");
  if (user.banned || (roles.includes("admin") && !user.twoFactorEnabled))
    throw new ORPCError("FORBIDDEN");
  return { db, config, userId: user.id, roles, requestId: crypto.randomUUID() };
}
