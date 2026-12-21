import { asc, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Auth } from "./lib/auth.js";
import type { Database } from "./db/index.js";
import { auditEvents, groups } from "./db/schema.js";
import { procedure, createPermissions } from "./permissions.js";

export const health = () => ({ status: "ok" });
export function createRouter(db: Database, auth: Auth) {
  const { staffProcedure, managerProcedure } = createPermissions(auth);
  return {
    health: procedure.handler(health),
    groups: {
      list: staffProcedure.handler(() =>
        db
          .select({ id: groups.id, name: groups.name })
          .from(groups)
          .where(isNull(groups.archivedAt))
          .orderBy(asc(groups.id)),
      ),
      create: managerProcedure
        .input(z.object({ name: z.string().trim().min(1).max(200) }).strict())
        .handler(({ context, input }) =>
          db.transaction(async (tx) => {
            const [group] = await tx
              .insert(groups)
              .values({
                name: input.name,
              })
              .returning({ id: groups.id, name: groups.name });
            if (!group) throw new Error("Group insert failed");
            await tx.insert(auditEvents).values({
              actorId: context.userId,
              action: "groups.create",
              recordId: group.id,
            });
            return group;
          }),
        ),
    },
  };
}
