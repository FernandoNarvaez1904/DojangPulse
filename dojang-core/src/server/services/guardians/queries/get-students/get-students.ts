import { publicId, resolveId } from "../../../identity";
import { type Context, allow, z, rows } from "../../../core";

export const guardiansGetStudentsInput = z.strictObject({
  contactId: publicId,
});
export async function guardiansGetStudents(
  c: Context,
  input: z.output<typeof guardiansGetStudentsInput>,
) {
  allow(c, "staff");
  const i = {
    ...input,
    contactId: await resolveId(c, "contacts", input.contactId),
  };

  return rows(
    c,
    "SELECT r.student_id,l.relationship,l.guardian,l.emergency FROM @personContact l JOIN @registration r ON r.person_id=l.person_id WHERE contact_id=?",
    i.contactId,
  );
}
