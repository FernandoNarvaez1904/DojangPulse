import {
  type Context,
  allow,
  z,
  id,
  student,
  page,
  rows,
  person,
} from "../../../core";

export const enrollmentGetHistoryInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function enrollmentGetHistory(
  c: Context,
  i: z.output<typeof enrollmentGetHistoryInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @personGroup WHERE personId=? AND id>? ORDER BY id LIMIT ?",
    await person(c, i.studentId),
    i.after,
    i.limit,
  );
}
