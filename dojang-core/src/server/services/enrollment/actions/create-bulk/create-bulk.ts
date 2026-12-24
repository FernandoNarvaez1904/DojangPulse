import {
  type Context,
  z,
  allow,
  student,
  stmt,
  guard,
  write,
  fail,
} from "../../../core";

import { publicId } from "../../../identity";
export const enrollmentCreateBulkInput = z.strictObject({
  groupId: publicId,
  studentIds: z.array(student).min(1).max(50),
});
export async function enrollmentCreateBulk(
  c: Context,
  i: z.output<typeof enrollmentCreateBulkInput>,
) {
  allow(c, "staff");

  const count = i.studentIds.length;
  if (new Set(i.studentIds).size !== count) fail("BAD_REQUEST");
  await write(c, "enrollment.createBulk", i.groupId, [
    stmt(
      c,
      `INSERT INTO @personGroup(personId,groupId)
SELECT p.id,g.id FROM json_each(?) j JOIN @registration r ON r.student_id=j.value JOIN @persons p ON p.id=r.person_id JOIN @groups g ON g.public_id=? WHERE p.archived_at IS NULL AND p.isCoach=0 AND g.archived_at IS NULL`,
      JSON.stringify(i.studentIds),
      i.groupId,
    ),
    guard(c, "changes()=?", count),
  ]);
  return { count };
}
