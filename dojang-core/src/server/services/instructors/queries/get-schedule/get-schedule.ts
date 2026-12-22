import {
  type Context,
  allow,
  z,
  id,
  student,
  page,
  rows,
  one,
  person,
  office,
} from "../../../core";

export const instructorsGetScheduleInput = z.strictObject({
  coach: student,
  ...page,
});
export async function instructorsGetSchedule(
  c: Context,
  i: z.output<typeof instructorsGetScheduleInput>,
) {
  allow(c, "coach", "staff");
  const p = await person(c, i.coach);
  if (!office(c))
    await one(
      c,
      "SELECT 1 FROM @persons WHERE user_id=? AND id=? AND isCoach=1",
      c.userId,
      p,
    );
  return rows(
    c,
    "SELECT id,public_id,start_time,end_time,state FROM @classSession s WHERE (coach_id=? OR EXISTS(SELECT 1 FROM @classInstructor ci WHERE ci.session_id=s.id AND ci.coach_id=?)) AND id>? ORDER BY id LIMIT ?",
    p,
    p,
    i.after,
    i.limit,
  );
}
