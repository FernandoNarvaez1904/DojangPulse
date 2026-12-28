import { expectedStudents } from "../../../roster";
import { publicId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  stmt,
  guard,
  write,
  lesson,
} from "../../../core";

export const classesStartInput = z.strictObject({ classId: publicId });
export async function classesStart(
  c: Context,
  i: z.output<typeof classesStartInput>,
) {
  allow(c);
  const s = await lesson(c, i.classId);
  return write(c, "classes.start", i.classId, [
    stmt(
      c,
      "UPDATE @classSession SET revision=revision+1,state='active' WHERE id=? AND state='scheduled'",
      Number(s.id),
    ),
    guard(c),
    stmt(
      c,
      `INSERT INTO @class_roster(session_id,person_id)
${expectedStudents}`,
      Number(s.id),
    ),
  ]);
}
