import {
  type Context,
  z,
  allow,
  one,
  fail,
  stmt,
  write,
  guard,
  name,
} from "../../../core";
import { publicId } from "../../../identity";
import {
  revision,
  examDate,
  schoolToday,
  noResults,
  validateMove,
} from "../../../exam-calendar";
import { notice } from "../../../exam";
export const examinationsRescheduleInput = z.strictObject({
  examId: publicId,
  revision,
  date: examDate,
  reason: name,
});
export async function examinationsReschedule(
  c: Context,
  i: z.output<typeof examinationsRescheduleInput>,
) {
  allow(c);
  const today = await schoolToday(c);
  const exam = await one(
    c,
    "SELECT e.*,s.first_date,s.end_date,s.interval_months FROM @examination e LEFT JOIN @exam_series s ON s.public_id=e.series_id WHERE e.public_id=?",
    i.examId,
  );
  if (i.date < today || i.date === exam.date) fail("BAD_REQUEST");
  validateMove(exam, i.date);
  return write(
    c,
    "examinations.reschedule",
    i.examId,
    [
      stmt(
        c,
        `UPDATE @examination AS e SET date=?,revision=revision+1 WHERE public_id=? AND revision=? AND state='scheduled' AND date>=? AND ${noResults}
  AND NOT EXISTS(SELECT 1 FROM @exam_grade g WHERE g.exam_id=e.public_id)
  AND (series_id IS NULL OR (NOT EXISTS(SELECT 1 FROM @exam_series s WHERE s.public_id=e.series_id AND s.end_date<?)
  AND NOT EXISTS(SELECT 1 FROM @examination other WHERE other.series_id=e.series_id AND other.state<>'cancelled' AND ((other.cycle<e.cycle AND other.date>=?) OR (other.cycle>e.cycle AND other.date<=?)))))`,
        i.date,
        i.examId,
        i.revision,
        today,
        i.date,
        i.date,
        i.date,
      ),
      guard(c),
      notice(c, i.examId, "moved"),
    ],
    i.reason,
  );
}
