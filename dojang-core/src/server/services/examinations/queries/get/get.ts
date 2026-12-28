import { type Context, z } from "../../../core";
import { publicId } from "../../../identity";
import { readExam, examInfo } from "../../../exam";
export const examinationsGetInput = z.strictObject({ examId: publicId });
export async function examinationsGet(
  c: Context,
  i: z.output<typeof examinationsGetInput>,
) {
  const exam = await readExam(c, i.examId);
  return examInfo(exam);
}
