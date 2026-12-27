import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  rows,
  person,
  lesson,
} from "../../../core";

export const medicalGetEmergencySummaryInput = z.strictObject({
  studentId: student,
  classId: publicId,
});
export async function medicalGetEmergencySummary(
  c: Context,
  i: z.output<typeof medicalGetEmergencySummaryInput>,
) {
  allow(c, "coach");
  const s = await lesson(c, i.classId),
    p = await person(c, i.studentId);
  console.info({
    action: "medical.emergencyRead",
    actor: c.userId,
    requestId: c.requestId,
  });
  return rows(
    c,
    `SELECT m.allergies,m.instructions,t.name contactName,t.phone,t.relationship FROM @class_roster cr
 LEFT JOIN @medical m ON m.person_id=cr.person_id
 LEFT JOIN (SELECT pc.person_id,c.name,c.phone,pc.relationship FROM @personContact pc JOIN @contacts c ON c.id=pc.contact_id WHERE pc.emergency=1 AND c.archived_at IS NULL) t ON t.person_id=cr.person_id
 WHERE cr.person_id=? AND cr.session_id=? AND (m.person_id IS NOT NULL OR t.person_id IS NOT NULL) ORDER BY t.name`,
    p,
    Number(s.id),
  );
}
