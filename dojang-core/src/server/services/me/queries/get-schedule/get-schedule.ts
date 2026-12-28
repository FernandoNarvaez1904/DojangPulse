import { range, order, times } from "../../../browse";
import { type Context, z, student, rows, linked } from "../../../core";

export const meGetScheduleInput = z.strictObject({
  studentId: student,
  ...range,
});
export async function meGetSchedule(
  c: Context,
  i: z.output<typeof meGetScheduleInput>,
) {
  const sort = order(i.sort);
  return rows(
    c,
    `SELECT a.id,a.public_id,a.revision,start_time,end_time,state,(SELECT coalesce(q.decision,'pending') FROM @absence_request q WHERE q.session_id=a.id AND q.person_id=p.personId AND NOT EXISTS(SELECT 1 FROM @attendance m WHERE m.session_id=q.session_id AND m.person_id=q.person_id AND m.status='present')) absenceStatus,group_concat(t.name,', ') AS groupNames FROM @classSession a JOIN @classSessionGroup g ON g.session_id=a.id JOIN @groups t ON g.group_id=t.id JOIN @personGroup p ON p.groupId=g.group_id WHERE p.personId=? AND p.removed_at IS NULL AND a.archived_at IS NULL AND a.state IN ('scheduled','active') AND a.start_time>=? AND a.start_time<? GROUP BY a.id ORDER BY a.start_time ${sort},a.id ${sort} LIMIT ? OFFSET ?`,
    await linked(c, i.studentId),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
