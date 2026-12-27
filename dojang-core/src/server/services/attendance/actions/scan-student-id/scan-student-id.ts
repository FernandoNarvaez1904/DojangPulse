import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  fail,
  one,
  z,
  id,
  student,
  lesson,
} from "../../../core";
import { record } from "../../../checkin";
export const attendanceScanStudentIdInput = z
  .strictObject({
    classId: publicId,
    studentId: student.optional(),
    cardUrl: z.url().max(512).optional(),
    method: z.enum(["barcode", "student_qr"]),
    idempotencyKey: id,
  })
  .refine((i) => Boolean(i.studentId) !== Boolean(i.cardUrl));
export async function attendanceScanStudentId(
  c: Context,
  i: z.output<typeof attendanceScanStudentIdInput>,
) {
  allow(c, "coach");
  const session = await lesson(c, i.classId);
  let studentId = i.studentId,
    cardToken: string | undefined;
  if (i.cardUrl) {
    const link = new URL(i.cardUrl);
    if (
      i.method !== "student_qr" ||
      link.origin !== new URL(c.config.BETTER_AUTH_URL).origin ||
      !/^\/id\/[a-f0-9]{32}$/.test(link.pathname)
    )
      fail("BAD_REQUEST");
    cardToken = link.pathname.slice(4);
    studentId = String(
      (
        await one(
          c,
          "SELECT r.student_id FROM @registration r JOIN @persons p ON p.id=r.person_id JOIN @class_roster cr ON cr.person_id=p.id WHERE cr.session_id=? AND p.card_token=? AND p.archived_at IS NULL AND p.isCoach=0",
          Number(session.id),
          cardToken,
        )
      ).student_id,
    );
  }
  if (!studentId) fail("BAD_REQUEST");
  return record(
    c,
    session,
    [{ studentId, status: "present" }],
    i.method,
    i.idempotencyKey,
    cardToken,
  );
}
