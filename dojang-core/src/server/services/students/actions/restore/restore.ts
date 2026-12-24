import {
  type Context,
  allow,
  z,
  student,
  stmt,
  guard,
  write,
} from "../../../core";

export const studentsRestoreInput = z.strictObject({ studentId: student });
export async function studentsRestore(
  c: Context,
  i: z.output<typeof studentsRestoreInput>,
) {
  allow(c, "staff");
  return write(c, "students.restore", i.studentId, [
    stmt(
      c,
      "UPDATE @persons SET archived_at=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?) AND isCoach=0 AND archived_at IS NOT NULL",
      null,
      i.studentId,
    ),
    guard(c),
  ]);
}
