import { type Context, rows } from "./core";
export const expectedStudents = `SELECT DISTINCT cg.session_id,p.id AS person_id FROM @classSessionGroup cg JOIN @personGroup pg ON cg.group_id=pg.groupId JOIN @persons p ON pg.personId=p.id WHERE cg.session_id=? AND pg.removed_at IS NULL AND p.archived_at IS NULL`;
export function rosterRows(c: Context, sessionId: number) {
  return rows(
    c,
    "SELECT (SELECT n.code FROM @ranks cur JOIN @ranks n ON n.id=cur.nextRankId WHERE cur.id=p.currentRank AND n.archived_at IS NULL) nextRankId,(SELECT t.code FROM @rank_path x JOIN @ranks t ON t.id=x.target WHERE x.source=p.currentRank AND x.preferred=0) alternateRankId,student_id,firstName,lastName,status,method,a.revision,CASE WHEN a.id IS NULL AND EXISTS(SELECT 1 FROM @absence_request q WHERE q.session_id=cr.session_id AND q.person_id=p.id AND q.decision IS NULL) THEN 1 ELSE 0 END pendingAbsence FROM @class_roster cr JOIN @persons p ON p.id=cr.person_id JOIN @registration r ON r.person_id=p.id LEFT JOIN @attendance a ON a.person_id=p.id AND a.session_id=cr.session_id WHERE cr.session_id=? ORDER BY lastName,firstName",
    sessionId,
  );
}
