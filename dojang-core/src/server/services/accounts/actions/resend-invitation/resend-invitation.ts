import {
  type Context,
  z,
  allow,
  stmt,
  guard,
  write,
  ulid,
  digest,
} from "../../../core";
import { inviteToken } from "../../../invitations";
import { publicId } from "../../../identity";
export const accountsResendInvitationInput = z.strictObject({ id: publicId });
export async function accountsResendInvitation(
  c: Context,
  i: z.output<typeof accountsResendInvitationInput>,
) {
  allow(c);

  const key = ulid(),
    token = await inviteToken(c.config.INVITATION_SECRET, key);
  return write(c, "accounts.resendInvitation", key, [
    stmt(
      c,
      `INSERT INTO @invitation(id,email,role,person_id,contact_id,token_hash,expires)
SELECT ?,email,role,person_id,contact_id,?,? FROM @invitation a WHERE a.id=? AND a.role IN ('admin','coach','student','guardian') AND state IN ('pending','expired')
AND NOT EXISTS(SELECT 1 FROM @invitation b WHERE b.email=a.email AND b.role=a.role AND b.person_id IS a.person_id AND b.id<>a.id AND b.state IN ('accepted','pending') AND b.expires>=a.expires)
AND (a.person_id IS NULL OR EXISTS(SELECT 1 FROM @persons WHERE id=a.person_id AND archived_at IS NULL))
AND (a.role<>'guardian' OR EXISTS(SELECT 1 FROM @personContact pc JOIN @contacts t ON t.id=pc.contact_id WHERE pc.person_id=a.person_id AND pc.contact_id=a.contact_id AND guardian=1 AND t.archived_at IS NULL))`,
      key,
      await digest(token),
      Date.now() + 172800000,
      i.id,
    ),
    guard(c),
    stmt(c, "UPDATE @invitation SET state='revoked' WHERE id=?", i.id),
    guard(c),
    stmt(
      c,
      "INSERT INTO @outbox_event(id,kind,payload,created_at) VALUES(?,'email.invitation',?,?) RETURNING id",
      key,
      JSON.stringify({ id: key }),
      Date.now(),
    ),
  ]);
}
