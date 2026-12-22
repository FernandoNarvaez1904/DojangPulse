import { type Context, z, id, student, rows } from "../../../core";

export const meGetStudentsInput = z.strictObject({});
export async function meGetStudents(
  c: Context,
  i: z.output<typeof meGetStudentsInput>,
) {
  return rows(
    c,
    `SELECT student_id,firstName,lastName FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE p.archived_at IS NULL AND ((? AND p.user_id=?) OR (? AND EXISTS(SELECT 1 FROM @guardian_access a JOIN @contacts t ON a.contact_id=t.id JOIN @personContact pc ON pc.contact_id=a.contact_id AND pc.person_id=a.person_id WHERE a.person_id=p.id AND a.user_id=? AND guardian=1 AND t.archived_at IS NULL)))`,
    Number(c.roles.includes("student")),
    c.userId,
    Number(c.roles.includes("guardian")),
    c.userId,
  );
}
