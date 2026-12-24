import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  audit,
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
  allow(c, "coach", "staff");
  const s = await lesson(c, i.classId),
    p = await person(c, i.studentId);
  await audit(c, "medical.emergencyRead", i.studentId).run();
  return rows(
    c,
    "SELECT allergies,instructions FROM @medical WHERE person_id=? AND EXISTS(SELECT 1 FROM @class_roster WHERE session_id=? AND person_id=?)",
    p,
    Number(s.id),
    p,
  );
}
