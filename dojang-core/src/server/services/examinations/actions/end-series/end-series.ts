import {
  type Context,
  z,
  allow,
  fail,
  stmt,
  write,
  guard,
  name,
} from "../../../core";
import { publicId } from "../../../identity";
import { revision, examDate, schoolToday } from "../../../exam-calendar";
export const examinationsEndSeriesInput = z.strictObject({
  seriesId: publicId,
  revision,
  endDate: examDate,
  reason: name,
});
export async function examinationsEndSeries(
  c: Context,
  i: z.output<typeof examinationsEndSeriesInput>,
) {
  allow(c);
  if (i.endDate < (await schoolToday(c))) fail("BAD_REQUEST");
  return write(
    c,
    "examinations.endSeries",
    i.seriesId,
    [
      guard(
        c,
        `NOT EXISTS(SELECT 1 FROM @examination e JOIN @exam_candidate a ON a.exam_id=e.public_id
  WHERE e.series_id=? AND e.date>? AND e.state='scheduled')`,
        i.seriesId,
        i.endDate,
      ),
      stmt(
        c,
        "UPDATE @exam_series SET revision=revision+1,end_date=max(first_date,?) WHERE public_id=? AND revision=? AND (end_date IS NULL OR end_date>?)",
        i.endDate,
        i.seriesId,
        i.revision,
        i.endDate,
      ),
      guard(c),
      stmt(
        c,
        "UPDATE @examination SET state='cancelled',revision=revision+1 WHERE series_id=? AND date>? AND state='scheduled'",
        i.seriesId,
        i.endDate,
      ),
    ],
    i.reason,
  );
}
