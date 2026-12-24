import {
  type Context,
  allow,
  z,
  id,
  student,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const guardiansRevokeAccessInput = z.strictObject({
  studentId: student,
  userId: id,
});
export async function guardiansRevokeAccess(
  c: Context,
  i: z.output<typeof guardiansRevokeAccessInput>,
) {
  allow(c);
  const personId = await person(c, i.studentId);
  return write(c, "guardians.revokeAccess", i.studentId, [
    stmt(
      c,
      "UPDATE @invitation SET state='revoked' WHERE role='guardian' AND state IN ('pending','expired') AND person_id=? AND lower(email)=(SELECT lower(email) FROM @user WHERE id=?)",
      personId,
      i.userId,
    ),
    stmt(
      c,
      "DELETE FROM @guardian_access WHERE person_id=? AND user_id=?",
      personId,
      i.userId,
    ),
    guard(c),
  ]);
}
