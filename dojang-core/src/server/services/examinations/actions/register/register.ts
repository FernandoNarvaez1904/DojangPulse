import { rankCode } from "../../../../../ranks";
import {
  type Context,
  z,
  allow,
  student,
  person,
  write,
  stmt,
  guard,
  one,
  fail,
} from "../../../core";
import { publicId, resolveId } from "../../../identity";
import { notice } from "../../../exam";
import { schoolToday } from "../../../exam-calendar";
export const examinationsRegisterInput = z.strictObject({
  examId: publicId,
  studentId: student,
  to: rankCode,
});
export async function examinationsRegister(
  c: Context,
  i: z.output<typeof examinationsRegisterInput>,
) {
  allow(c);
  const p = await person(c, i.studentId),
    to = await resolveId(c, "ranks", i.to);
  const exam = await one(
    c,
    "SELECT * FROM @examination WHERE public_id=? AND state='scheduled'",
    i.examId,
  );
  const from = await one(
    c,
    "SELECT r.id FROM @ranks r JOIN @persons p ON r.id=p.currentRank WHERE p.id=? AND r.archived_at IS NULL",
    p,
  );
  if (
    !(await stmt(
      c,
      "SELECT 1 FROM @rank_path WHERE source=? AND target=?",
      Number(from.id),
      to,
    ).first())
  )
    fail();
  const today = await schoolToday(c);
  return write(c, "examinations.register", i.examId, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @examination WHERE public_id=? AND state='scheduled' AND revision=? AND date>=?)",
      i.examId,
      Number(exam.revision),
      today,
    ),
    stmt(
      c,
      `INSERT INTO @exam_candidate(exam_id,student_id,from_rank,to_rank)
 SELECT ?,p.id,p.currentRank,t.id FROM @persons p JOIN @ranks r ON r.id=p.currentRank JOIN @ranks t ON t.id=?
 WHERE p.id=? AND p.archived_at IS NULL AND p.currentRank=? AND r.archived_at IS NULL AND t.archived_at IS NULL AND EXISTS(SELECT 1 FROM @rank_path WHERE source=r.id AND target=t.id)`,
      i.examId,
      to,
      p,
      Number(from.id),
    ),
    guard(c),
    notice(c, i.examId, "registered", p),
  ]);
}
