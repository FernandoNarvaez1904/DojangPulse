import {
  type Context,
  z,
  allow,
  student,
  one,
  rows,
  person,
} from "../../../core";
import { guardians } from "../../../views";
export const studentsGetProfileInput = z.strictObject({ studentId: student });
export async function studentsGetProfile(
  c: Context,
  i: z.output<typeof studentsGetProfileInput>,
) {
  allow(c, "staff");

  const p = await person(c, i.studentId);
  const profile = await one(
    c,
    "SELECT ? AS studentId,firstName,lastName,birthDate,currentRank,height,weight,email,phone,address,p.revision,r.name AS rankName FROM @persons p JOIN @ranks r ON r.id=p.currentRank WHERE p.id=?",
    i.studentId,
    p,
  );
  const groups = await rows(
    c,
    "SELECT g.public_id,g.name FROM @groups g JOIN @personGroup l ON g.id=l.groupId WHERE l.personId=? AND l.removed_at IS NULL AND g.archived_at IS NULL ORDER BY g.name",
    p,
  );
  const memberships = await rows(
    c,
    "SELECT * FROM @membership WHERE person_id=? ORDER BY starts_on DESC",
    p,
  );
  return { ...profile, groups, memberships, guardians: await guardians(c, p) };
}
