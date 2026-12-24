import { type Context, z, allow, name, rows } from "../../../core";
import { ordered, order } from "../../../browse";
export const accountsListInvitationsInput = z.strictObject({
  ...ordered,
  search: name.optional(),
  state: z.enum(["pending", "accepted", "revoked", "expired"]).optional(),
});
export async function accountsListInvitations(
  c: Context,
  i: z.output<typeof accountsListInvitationsInput>,
) {
  allow(c);

  const sort = order(i.sort);
  return rows(
    c,
    `WITH invites AS (SELECT a.id,a.role,a.email,a.expires,CASE WHEN a.state='pending' AND a.expires<=? THEN 'expired' ELSE a.state END AS state,r.student_id,t.public_id AS contactId FROM @invitation a LEFT JOIN @registration r ON r.person_id=a.person_id LEFT JOIN @contacts t ON t.id=a.contact_id)
SELECT * FROM invites WHERE (? IS NULL OR state=?) AND instr(lower(email),lower(?))>0 ORDER BY expires ${sort},id ${sort} LIMIT ? OFFSET ?`,
    Date.now(),
    i.state ?? null,
    i.state ?? null,
    i.search ?? "",
    i.limit + 1,
    c.position ?? 0,
  );
}
