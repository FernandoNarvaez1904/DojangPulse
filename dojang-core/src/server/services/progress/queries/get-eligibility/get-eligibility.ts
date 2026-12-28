import { rankCode } from "../../../../../ranks";
import { publicId, resolveId } from "../../../identity";
import { type Context, z, student, one, allow, linked } from "../../../core";
import { eligibility } from "../../../academic";
export const progressGetEligibilityInput = z.strictObject({
  studentId: student,
  to: rankCode,
  examId: publicId.optional(),
});
export async function progressGetEligibility(
  c: Context,
  input: z.output<typeof progressGetEligibilityInput>,
) {
  const i = { ...input, to: await resolveId(c, "ranks", input.to) };
  const p = await linked(c, i.studentId);
  if (i.examId) {
    allow(c);
    const exam = await one(
      c,
      "SELECT e.date FROM @exam_candidate a JOIN @examination e ON e.public_id=a.exam_id WHERE a.exam_id=? AND a.student_id=? AND a.to_rank=?",
      i.examId,
      p,
      i.to,
    );
    return eligibility(c, p, i.to, String(exam.date));
  }
  return eligibility(c, p, i.to);
}
