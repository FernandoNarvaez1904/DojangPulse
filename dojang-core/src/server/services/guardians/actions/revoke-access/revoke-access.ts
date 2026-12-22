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
  return write(c, "guardians.revokeAccess", i.studentId, [
    stmt(
      c,
      "DELETE FROM @guardian_access WHERE person_id=? AND user_id=?",
      await person(c, i.studentId),
      i.userId,
    ),
    guard(c),
  ]);
}
