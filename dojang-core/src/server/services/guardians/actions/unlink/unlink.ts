import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const guardiansUnlinkInput = z.strictObject({
  studentId: student,
  contactId: publicId,
});
export async function guardiansUnlink(
  c: Context,
  input: z.output<typeof guardiansUnlinkInput>,
) {
  allow(c);
  const i = {
    ...input,
    contactId: await resolveId(c, "contacts", input.contactId),
  };

  const p = await person(c, i.studentId);
  return write(c, "guardians.unlink", i.studentId, [
    stmt(
      c,
      "UPDATE @invitation SET state='revoked' WHERE role='guardian' AND person_id=? AND contact_id=? AND state IN ('pending','expired')",
      p,
      i.contactId,
    ),
    stmt(
      c,
      "DELETE FROM @guardian_access WHERE person_id=? AND contact_id=?",
      p,
      i.contactId,
    ),
    stmt(
      c,
      "DELETE FROM @personContact WHERE person_id=? AND contact_id=?",
      p,
      i.contactId,
    ),
    guard(c),
  ]);
}
