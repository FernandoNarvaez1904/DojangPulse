// Scheduled sessions use current enrollment. Started sessions use the frozen roster.
export const pendingAbsence = `FROM @absence_request q JOIN @classSession s ON s.id=q.session_id
 JOIN @persons p ON p.id=q.person_id JOIN @registration r ON r.person_id=p.id
 WHERE q.decision IS NULL AND s.archived_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM @attendance a WHERE a.session_id=s.id AND a.person_id=p.id)
 AND ((s.state='scheduled' AND p.archived_at IS NULL AND EXISTS(
 SELECT 1 FROM @classSessionGroup cg JOIN @personGroup pg ON pg.groupId=cg.group_id
 WHERE cg.session_id=s.id AND pg.personId=p.id AND pg.removed_at IS NULL))
 OR (s.state IN ('active','completed') AND EXISTS(SELECT 1 FROM @class_roster cr WHERE cr.session_id=s.id AND cr.person_id=p.id)))`;
