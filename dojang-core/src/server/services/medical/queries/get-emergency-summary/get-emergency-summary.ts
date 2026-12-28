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
  allow(c);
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
 LEFT JOIN (SELECT person_id,emergency_name AS name,emergency_phone AS phone,emergency_relationship AS relationship FROM @medical
 WHERE person_id=? AND (emergency_name IS NOT NULL OR emergency_phone IS NOT NULL OR emergency_relationship IS NOT NULL)
 UNION SELECT pc.person_id,c.name,c.phone,pc.relationship FROM @personContact pc JOIN @contacts c ON c.id=pc.contact_id WHERE pc.emergency=1 AND c.archived_at IS NULL) t ON t.person_id=cr.person_id
 WHERE cr.person_id=? AND cr.session_id=? AND (m.allergies IS NOT NULL OR m.instructions IS NOT NULL OR t.person_id IS NOT NULL) ORDER BY t.name`,
    p,
    p,
    Number(s.id),
  );
}
