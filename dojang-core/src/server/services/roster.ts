import { type Context, rows } from "./core";
export function rosterRows(c: Context, sessionId: number) {
  return rows(
    c,
    "SELECT student_id,firstName,lastName,status,method,a.revision FROM @class_roster cr JOIN @persons p ON p.id=cr.person_id JOIN @registration r ON r.person_id=p.id LEFT JOIN @attendance a ON a.person_id=p.id AND a.session_id=cr.session_id WHERE cr.session_id=? ORDER BY lastName,firstName",
    sessionId,
  );
}
