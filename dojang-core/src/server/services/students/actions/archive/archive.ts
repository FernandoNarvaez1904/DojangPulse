import {
  type Context,
  allow,
  z,
  student,
  stmt,
  guard,
  write,
} from "../../../core";

export const studentsArchiveInput = z.strictObject({ studentId: student });
export async function studentsArchive(
  c: Context,
  i: z.output<typeof studentsArchiveInput>,
) {
  allow(c, "staff");
  return write(c, "students.archive", i.studentId, [
    stmt(
      c,
      "UPDATE @persons SET archived_at=? WHERE id=(SELECT person_id FROM @registration WHERE student_id=?) AND isCoach=0 AND archived_at IS NULL",
      Date.now(),
      i.studentId,
    ),
    guard(c),
  ]);
}
