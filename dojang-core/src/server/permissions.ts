import { os, ORPCError } from "@orpc/server";
import type { Auth } from "./lib/auth.js";

export const procedure = os.$context<{ headers: Headers }>();

// Registration alone never grants access to school records.
export function createPermissions(auth: Auth) {
  const staffProcedure = procedure.use(async ({ context, next }) => {
    const session = await auth.api.getSession({ headers: context.headers });
    if (!session) throw new ORPCError("UNAUTHORIZED");
    const roles = session.user.role?.split(",") ?? [];
    const canManage = roles.includes("admin");
    if (session.user.banned || (!canManage && !roles.includes("staff")))
      throw new ORPCError("FORBIDDEN");
    return next({ context: { userId: session.user.id, canManage } });
  });

  const managerProcedure = staffProcedure.use(({ context, next }) => {
    if (!context.canManage) throw new ORPCError("FORBIDDEN");
    return next();
  });

  return { staffProcedure, managerProcedure };
}
