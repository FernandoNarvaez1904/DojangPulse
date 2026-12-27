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
    `SELECT a.id,a.public_id,a.revision,start_time,end_time,state,group_concat(t.name,', ') AS groupNames, (SELECT firstName||' '||lastName FROM @persons WHERE id=a.coach_id) coachName FROM @classSession a JOIN @classSessionGroup g ON g.session_id=a.id JOIN @groups t ON g.group_id=t.id JOIN @personGroup p ON p.groupId=g.group_id WHERE p.personId=? AND p.removed_at IS NULL AND a.state IN ('scheduled','active') AND a.start_time>=? AND a.start_time<? GROUP BY a.id ORDER BY a.start_time ${sort},a.id ${sort} LIMIT ? OFFSET ?`,
    await linked(c, i.studentId),
    ...(await times(c, i)),
    i.limit + 1,
    c.position ?? 0,
  );
}
