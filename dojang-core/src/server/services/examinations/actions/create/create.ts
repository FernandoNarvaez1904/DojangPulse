import { type Context, z, allow, fail, ulid, stmt, write } from "../../../core";
import { examDate, schoolToday } from "../../../exam-calendar";
import { examOptions } from "../../../exam";
export const examinationsCreateInput = z.strictObject({
  ...examOptions,
  date: examDate,
});
export async function examinationsCreate(
  c: Context,
  i: z.output<typeof examinationsCreateInput>,
) {
  allow(c);
  if (i.date < (await schoolToday(c))) fail("BAD_REQUEST");
  const id = ulid();
  return write(c, "examinations.create", id, [
    stmt(
      c,
      "INSERT INTO @examination(public_id,name,date,fee_minor,rubric) VALUES(?,?,?,?,?) RETURNING public_id",
      id,
      i.name,
      i.date,
      i.feeMinor,
      i.rubric ? JSON.stringify(i.rubric) : null,
    ),
  ]);
}
