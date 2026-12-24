import {
  type Context,
  z,
  allow,
  stmt,
  guard,
  write,
  name,
} from "../../../core";
import { publicId } from "../../../identity";
export const milestonesRevokeInput = z.strictObject({
  badgeId: publicId,
  reason: name,
});
export async function milestonesRevoke(
  c: Context,
  i: z.output<typeof milestonesRevokeInput>,
) {
  allow(c);
  return write(
    c,
    "milestones.revoke",
    i.badgeId,
    [
      stmt(
        c,
        "INSERT INTO @badge_revocation(badge_id,actor,reason) SELECT public_id,?,? FROM @badge WHERE public_id=?",
        c.userId,
        i.reason,
        i.badgeId,
      ),
      guard(c),
    ],
    i.reason,
  );
}
