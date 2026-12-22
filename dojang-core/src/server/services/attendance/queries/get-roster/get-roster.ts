import { type Context, allow, z, id, rows, lesson } from "../../../core";

export const attendanceGetRosterInput = z.strictObject({ classId: id });
export async function attendanceGetRoster(
  c: Context,
  i: z.output<typeof attendanceGetRosterInput>,
) {
  allow(c, "coach", "staff");
  const s = await lesson(c, i.classId);
  return rows(
    c,
    "SELECT student_id,firstName,lastName,status,method,a.revision FROM @class_roster cr JOIN @persons p ON p.id=cr.person_id JOIN @registration r ON r.person_id=p.id LEFT JOIN @attendance a ON a.person_id=p.id AND a.session_id=cr.session_id WHERE cr.session_id=? ORDER BY lastName,firstName",
    Number(s.id),
  );
}
