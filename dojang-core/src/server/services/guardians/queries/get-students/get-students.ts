import { type Context, allow, z, amount, rows } from "../../../core";

export const guardiansGetStudentsInput = z.strictObject({ contactId: amount });
export async function guardiansGetStudents(
  c: Context,
  i: z.output<typeof guardiansGetStudentsInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT r.student_id,l.relationship,l.guardian,l.emergency FROM @personContact l JOIN @registration r ON r.person_id=l.person_id WHERE contact_id=?",
    i.contactId,
  );
}
