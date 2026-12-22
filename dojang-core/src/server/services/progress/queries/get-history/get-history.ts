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

export const progressGetHistoryInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function progressGetHistory(
  c: Context,
  i: z.output<typeof progressGetHistoryInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @progress_history WHERE person_id=? AND id>? ORDER BY id LIMIT ?",
    await person(c, i.studentId),
    i.after,
    i.limit,
  );
}
