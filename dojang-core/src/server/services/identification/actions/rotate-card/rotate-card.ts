import {
  type Context,
  allow,
  z,
  student,
  stmt,
  write,
  guard,
} from "../../../core";
export const identificationRotateCardInput = z.strictObject({
  studentId: student,
  url: z.url(),
});
export async function identificationRotateCard(
  c: Context,
  i: z.output<typeof identificationRotateCardInput>,
) {
  allow(c);
  return write(c, "identification.rotateCard", i.studentId, [
    stmt(
      c,
      "UPDATE @persons SET card_token=lower(hex(randomblob(16))) WHERE id=(SELECT person_id FROM @registration WHERE student_id=?) AND archived_at IS NULL AND isCoach=0 AND ?||card_token=?",
      i.studentId,
      new URL("/id/", c.config.BETTER_AUTH_URL).href,
      i.url,
    ),
    guard(c),
  ]);
}
