import {
  type Context,
  allow,
  z,
  id,
  student,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const classesRemoveInstructorInput = z.strictObject({
  classId: id,
  coach: student,
});
export async function classesRemoveInstructor(
  c: Context,
  i: z.output<typeof classesRemoveInstructorInput>,
) {
  allow(c, "staff");
  return write(c, "classes.removeInstructor", i.classId, [
    stmt(
      c,
      "DELETE FROM @classInstructor WHERE session_id IN(SELECT id FROM @classSession WHERE public_id=? AND state='scheduled') AND coach_id=?",
      i.classId,
      await person(c, i.coach),
    ),
    guard(c),
  ]);
}
