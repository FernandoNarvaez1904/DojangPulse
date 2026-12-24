import {
  type Context,
  z,
  allow,
  name,
  student,
  person,
  stmt,
  guard,
  write,
} from "../../../core";
import { resolveId, publicId } from "../../../identity";
export const guardiansUpdateInput = z.strictObject({
  studentId: student,
  contactId: publicId,
  guardian: z.boolean(),
  emergency: z.boolean(),
  relationship: name,
});
export async function guardiansUpdate(
  c: Context,
  i: z.output<typeof guardiansUpdateInput>,
) {
  allow(c);

  const p = await person(c, i.studentId),
    t = await resolveId(c, "contacts", i.contactId);
  return write(c, "guardians.update", i.studentId, [
    stmt(
      c,
      "UPDATE @personContact SET guardian=?,emergency=?,relationship=? WHERE person_id=? AND contact_id=?",
      Number(i.guardian),
      Number(i.emergency),
      i.relationship,
      p,
      t,
    ),
    guard(c),
    ...(!i.guardian
      ? [
          stmt(
            c,
            "DELETE FROM @guardian_access WHERE person_id=? AND contact_id=?",
            p,
            t,
          ),
          stmt(
            c,
            "UPDATE @invitation SET state='revoked' WHERE role='guardian' AND state IN ('pending','expired') AND person_id=? AND contact_id=?",
            p,
            t,
          ),
        ]
      : []),
  ]);
}
