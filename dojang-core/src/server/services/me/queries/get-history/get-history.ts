import { type Context, z, student, linked, rows } from "../../../core";
import { ordered, order } from "../../../browse";

export const meGetHistoryInput = z.strictObject({
  ...ordered,
  studentId: student,
  filter: z.enum(["all", "classes", "absences", "achievements"]).default("all"),
});
export async function meGetHistory(
  c: Context,
  i: z.output<typeof meGetHistoryInput>,
) {
  const personId = await linked(c, i.studentId);
  const sort = order(i.sort);
  return rows(
    c,
    `WITH profile AS (
 SELECT 'registration',public_id,created_at,'created','Expediente del alumno',NULL,NULL FROM @persons WHERE id=?
 UNION ALL
 SELECT 'group',g.public_id,pg.created_at,'joined',g.name,NULL,NULL FROM @personGroup pg JOIN @groups g ON g.id=pg.groupId WHERE pg.personId=?
 UNION ALL
 SELECT 'group',g.public_id,pg.removed_at,'left',g.name,NULL,NULL FROM @personGroup pg JOIN @groups g ON g.id=pg.groupId WHERE pg.personId=? AND pg.removed_at IS NOT NULL
 UNION ALL
 SELECT 'progress',r.public_id,ph.recorded_at,'evaluated',r.name,'Nivel '||ph.level,NULL
 FROM @progress_history ph JOIN @rankRequirement r ON r.id=ph.requirement_id WHERE ph.person_id=?
 ), records AS (
 SELECT 'class' kind,s.public_id eventKey,s.start_time occurredAt,CASE WHEN a.late=1 THEN 'late' ELSE a.status END status,
 coalesce((SELECT group_concat(g.name,', ') FROM @classSessionGroup cg JOIN @groups g ON g.id=cg.group_id WHERE cg.session_id=s.id),'Clase') title,
 CASE WHEN a.status!='present' THEN q.reason END reason,NULL classTime
 FROM @attendance a JOIN @classSession s ON s.id=a.session_id LEFT JOIN @absence_request q ON q.session_id=s.id AND q.person_id=a.person_id
 WHERE a.person_id=? AND s.state IN ('active','completed')
 UNION ALL
 SELECT 'request',s.public_id,coalesce(q.reviewed_at,q.requested_at),coalesce(q.decision,'pending'),'Solicitud de ausencia',q.reason,s.start_time
 FROM @absence_request q JOIN @classSession s ON s.id=q.session_id WHERE q.person_id=? AND s.state IN ('scheduled','active','completed') AND s.archived_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM @attendance a WHERE a.session_id=q.session_id AND a.person_id=q.person_id)
 UNION ALL
 SELECT 'badge',b.public_id,b.recorded_at,'earned',m.name,NULL,NULL FROM @badge b JOIN @milestone m ON m.public_id=b.milestone_id
 WHERE b.student_id=? AND NOT EXISTS(SELECT 1 FROM @badge_revocation WHERE badge_id=b.public_id)
 UNION ALL
 SELECT 'promotion',h.public_id,h.recorded_at,CASE WHEN h.success=1 THEN 'promoted' ELSE 'failed' END,r.name,NULL,NULL
 FROM @rankPromotion h JOIN @ranks r ON r.id=h.toRank WHERE h.studentId=? AND NOT EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=h.id)
 UNION ALL
 SELECT 'exam',e.public_id,h.recorded_at,CASE WHEN h.success=1 THEN 'passed' ELSE 'failed' END,e.name,NULL,NULL
 FROM @exam_candidate ec JOIN @examination e ON e.public_id=ec.exam_id JOIN @rankPromotion h ON h.id=ec.promotion_id
 WHERE ec.student_id=? AND NOT EXISTS(SELECT 1 FROM @promotion_correction pc WHERE pc.promotion_id=h.id)
 ), activity AS (SELECT * FROM records UNION ALL SELECT * FROM profile) SELECT * FROM activity WHERE CASE ? WHEN 'classes' THEN kind='class' WHEN 'absences' THEN kind='request' OR (kind='class' AND status NOT IN ('present','late')) WHEN 'achievements' THEN kind IN ('badge','promotion','exam','progress') ELSE 1 END
 ORDER BY occurredAt ${sort},kind,eventKey,status,reason LIMIT ? OFFSET ?`,
    personId,
    personId,
    personId,
    personId,
    personId,
    personId,
    personId,
    personId,
    personId,
    i.filter,
    i.limit + 1,
    c.position ?? 0,
  );
}
