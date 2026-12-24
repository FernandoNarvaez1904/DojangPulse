import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  name,
  student,
  stmt,
  write,
  person,
} from "../../../core";

export const guardiansLinkInput = z.strictObject({
  studentId: student,
  contactId: publicId,
  relationship: name,
  guardian: z.boolean(),
  emergency: z.boolean(),
});
export async function guardiansLink(
  c: Context,
  input: z.output<typeof guardiansLinkInput>,
) {
  allow(c);
  const i = {
    ...input,
    contactId: await resolveId(c, "contacts", input.contactId),
  };

  return write(c, "guardians.link", i.studentId, [
    stmt(
      c,
      "INSERT INTO @personContact(person_id,contact_id,relationship,guardian,emergency) VALUES(?,?,?,?,?) RETURNING id",
      await person(c, i.studentId),
      i.contactId,
      i.relationship,
      Number(i.guardian),
      Number(i.emergency),
    ),
  ]);
}
