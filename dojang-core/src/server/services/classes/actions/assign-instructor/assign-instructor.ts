import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  student,
  stmt,
  write,
  person,
  lesson,
} from "../../../core";

export const classesAssignInstructorInput = z.strictObject({
  classId: publicId,
  coachId: student,
});
export async function classesAssignInstructor(
  c: Context,
  i: z.output<typeof classesAssignInstructorInput>,
) {
  allow(c, "staff");
  const s = await lesson(c, i.classId);
  return write(c, "classes.assignInstructor", i.classId, [
    stmt(
      c,
      "INSERT INTO @classInstructor(session_id,coach_id) VALUES(?,?)",
      Number(s.id),
      await person(c, i.coachId),
    ),
  ]);
}
