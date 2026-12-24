import {
  type Context,
  allow,
  z,
  id,
  name,
  stmt,
  guard,
  write,
  fail,
} from "../../../core";

export const accountsRevokeRoleInput = z.strictObject({
  id,
  role: z.enum(["staff", "coach", "guardian", "student", "admin"]),
  reason: name,
});
export async function accountsRevokeRole(
  c: Context,
  i: z.output<typeof accountsRevokeRoleInput>,
) {
  allow(c);
  if (i.id === c.userId) fail("FORBIDDEN");
  return write(
    c,
    "accounts.revokeRole",
    i.id,
    [
      stmt(
        c,
        "UPDATE @user SET role=coalesce(nullif(trim(replace(','||role||',',','||?||',',','),','),''),'user') WHERE id=? AND instr(','||role||',',','||?||',')>0",
        i.role,
        i.id,
        i.role,
      ),
      guard(c),
      ...(i.role === "staff"
        ? [
            stmt(
              c,
              "DELETE FROM @permission_grant WHERE user_id=? AND permission IN ('medical.read','medical.update')",
              i.id,
            ),
          ]
        : []),
      ...(i.role === "coach"
        ? [
            stmt(
              c,
              "DELETE FROM @permission_grant WHERE user_id=? AND permission='promotions.approve'",
              i.id,
            ),
          ]
        : []),
      ...(i.role === "guardian"
        ? [stmt(c, "DELETE FROM @guardian_access WHERE user_id=?", i.id)]
        : []),
      stmt(c, "DELETE FROM @session WHERE user_id=?", i.id),
    ],
    i.reason,
  );
}
