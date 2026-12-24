import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  ulid,
  stmt,
  write,
  one,
  fail,
  digest,
  person,
} from "../../../core";
import { inviteToken } from "../../../invitations";
export const accountsInviteInput = z.strictObject({
  email: z.email().toLowerCase(),
  role: z.enum(["admin", "coach", "student", "staff", "guardian"]),
  studentId: student.optional(),
  contactId: publicId.optional(),
  verified: z.literal(true),
});
export async function accountsInvite(
  c: Context,
  input: z.output<typeof accountsInviteInput>,
) {
  allow(c);
  const i = {
    ...input,
    contactId:
      input.contactId === undefined
        ? undefined
        : await resolveId(c, "contacts", input.contactId),
  };

  const key = ulid(),
    token = await inviteToken(c.config.INVITATION_SECRET, key);
  const p = i.studentId ? await person(c, i.studentId) : null;
  if (["guardian", "student", "coach"].includes(i.role) && !p)
    fail("BAD_REQUEST");
  if (i.role === "guardian")
    await one(
      c,
      "SELECT id FROM @personContact WHERE contact_id=? AND person_id=? AND guardian=1",
      i.contactId ?? null,
      p,
    );
  return write(c, "accounts.invite", key, [
    stmt(
      c,
      "UPDATE @invitation SET state='revoked' WHERE email=? AND role=? AND person_id IS ? AND state IN ('pending','expired')",
      i.email,
      i.role,
      p,
    ),
    stmt(
      c,
      "INSERT INTO @invitation(id,email,role,person_id,contact_id,token_hash,expires) VALUES(?,?,?,?,?,?,?)",
      key,
      i.email,
      i.role,
      p,
      i.contactId ?? null,
      await digest(token),
      Date.now() + 48 * 3600000,
    ),
    stmt(
      c,
      "INSERT INTO @outbox_event(id,kind,payload,created_at) VALUES(?,'email.invitation',?,?) RETURNING id",
      key,
      JSON.stringify({ id: key }),
      Date.now(),
    ),
  ]);
}
