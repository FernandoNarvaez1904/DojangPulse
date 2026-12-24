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
  allow(c, "coach", "staff");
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
SELECT DISTINCT cg.session_id,p.id FROM @classSessionGroup cg JOIN @personGroup pg ON cg.group_id=pg.groupId JOIN @persons p ON pg.personId=p.id WHERE cg.session_id=? AND pg.removed_at IS NULL AND p.archived_at IS NULL AND p.isCoach=0`,
      Number(s.id),
    ),
  ]);
}
