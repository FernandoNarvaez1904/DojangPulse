import {
  type Context,
  allow,
  z,
  id,
  name,
  student,
  amount,
  stmt,
  write,
  person,
} from "../../../core";

export const guardiansLinkInput = z.strictObject({
  studentId: student,
  contactId: amount,
  relationship: name,
  guardian: z.boolean(),
  emergency: z.boolean(),
});
export async function guardiansLink(
  c: Context,
  i: z.output<typeof guardiansLinkInput>,
) {
  allow(c);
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
