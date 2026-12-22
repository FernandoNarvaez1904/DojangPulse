import {
  type Context,
  z,
  id,
  student,
  page,
  rows,
  linked,
} from "../../../core";

export const meGetScheduleInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function meGetSchedule(
  c: Context,
  i: z.output<typeof meGetScheduleInput>,
) {
  return rows(
    c,
    "SELECT DISTINCT a.id,a.public_id,start_time,end_time,state FROM @classSession a JOIN @classSessionGroup g ON g.session_id=a.id JOIN @personGroup p ON p.groupId=g.group_id WHERE p.personId=? AND p.removed_at IS NULL AND a.state IN ('scheduled','active') AND a.id>? ORDER BY a.id LIMIT ?",
    await linked(c, i.studentId),
    i.after,
    i.limit,
  );
}
