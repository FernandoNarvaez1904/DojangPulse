import { type Context, rows, z } from "./core";
import { permitted, permissionsFor } from "../api/policy";
import { classFilters, times, order } from "./browse";
export async function sessions(
  c: Context,
  i: z.output<ReturnType<typeof filters>>,
  coachOnly: boolean,
) {
  const [start, end] = await times(c, i);
  const sort = order(i.sort);
  const show = permitted(
    c.roles,
    "classes.getAssignments",
    await permissionsFor(c),
  );
  return rows(
    c,
    `SELECT s.id,s.public_id,s.revision,s.state,s.start_time,s.end_time,
 CASE WHEN ? THEN (SELECT group_concat(g.name,', ') FROM @classSessionGroup l JOIN @groups g ON g.id=l.group_id WHERE l.session_id=s.id) END groupNames,
 CASE WHEN ? THEN (SELECT firstName||' '||lastName FROM @persons WHERE id=s.coach_id) END coachName
 FROM @classSession s
 WHERE s.archived_at IS NULL AND s.start_time>=? AND s.start_time<? AND (? IS NULL OR s.state=?)
 AND (?=0 OR EXISTS(SELECT 1 FROM @persons p WHERE p.user_id=? AND p.isCoach=1 AND p.archived_at IS NULL AND (s.coach_id=p.id OR EXISTS(SELECT 1 FROM @classInstructor ci WHERE ci.session_id=s.id AND ci.coach_id=p.id))))
 ORDER BY s.start_time ${sort},s.id ${sort} LIMIT ? OFFSET ?`,
    Number(show),
    Number(show),
    start,
    end,
    i.state ?? null,
    i.state ?? null,
    Number(coachOnly),
    c.userId,
    i.limit + 1,
    c.position ?? 0,
  );
}
export function filters() {
  return z.strictObject(classFilters);
}
export function guardians(c: Context, p: number) {
  return rows(
    c,
    `SELECT t.public_id,t.name,t.phone,t.email,l.relationship,l.guardian,l.emergency,a.user_id
 FROM @personContact l JOIN @contacts t ON t.id=l.contact_id
 LEFT JOIN @guardian_access a ON a.person_id=l.person_id AND a.contact_id=t.id
 WHERE l.person_id=? AND t.archived_at IS NULL ORDER BY t.name,t.id,a.user_id`,
    p,
  );
}
