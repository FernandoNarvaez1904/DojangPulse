import { type Context, z, allow, rows } from "../../../core";
import { ordered, order } from "../../../browse";
import { publicId } from "../../../identity";
import { pendingAbsence } from "../../../absence";
export const attendanceListAbsencesInput = z.strictObject({
  ...ordered,
  classId: publicId.optional(),
  reviewed: z.boolean().default(false),
});
export async function attendanceListAbsences(
  c: Context,
  i: z.output<typeof attendanceListAbsencesInput>,
) {
  allow(c);
  const reviewed = `FROM @absence_request q JOIN @classSession s ON s.id=q.session_id JOIN @persons p ON p.id=q.person_id JOIN @registration r ON r.person_id=p.id WHERE q.decision IS NOT NULL AND s.archived_at IS NULL`;
  const source = i.classId
    ? `FROM @absence_request q JOIN @classSession s ON s.id=q.session_id JOIN @persons p ON p.id=q.person_id JOIN @registration r ON r.person_id=p.id WHERE s.archived_at IS NULL AND (q.decision IS NOT NULL OR (q.session_id,q.person_id) IN (SELECT s.id,p.id ${pendingAbsence}))`
    : i.reviewed
      ? reviewed
      : pendingAbsence;
  return rows(
    c,
    `SELECT s.public_id classId,s.start_time,r.student_id,p.firstName,p.lastName,q.reason,q.decision,(SELECT group_concat(g.name,', ') FROM @classSessionGroup cg JOIN @groups g ON g.id=cg.group_id WHERE cg.session_id=s.id) groupNames ${source}
 AND (? IS NULL OR s.public_id=?) ORDER BY s.start_time ${order(i.sort)},s.id,p.id LIMIT ? OFFSET ?`,
    i.classId ?? null,
    i.classId ?? null,
    i.limit + 1,
    c.position ?? 0,
  );
}
