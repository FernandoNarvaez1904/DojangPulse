import { type Context, z, rows } from "../../../core";
import { publicId } from "../../../identity";
import { readExam, examInfo } from "../../../exam";
export const examinationsGetInput = z.strictObject({ examId: publicId });
export async function examinationsGet(
  c: Context,
  i: z.output<typeof examinationsGetInput>,
) {
  const exam = await readExam(c, i.examId);
  const examiners = await rows(
    c,
    "SELECT x.coach_id,p.firstName,p.lastName FROM @examiner x JOIN @persons p ON x.coach_id=p.id WHERE exam_id=? ORDER BY x.coach_id",
    i.examId,
  );
  return { ...examInfo(exam), examiners };
}
