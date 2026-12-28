import { shinsa, isShinsa } from "../../../../../lib/shinsa";
import {
  type Context,
  z,
  allow,
  fail,
  ulid,
  stmt,
  write,
  guard,
} from "../../../core";
import { schoolToday, upcoming, generateCycles } from "../../../exam-calendar";
import { seriesOptions } from "../../../exam";
export const examinationsCreateSeriesInput = z.strictObject({
  ...seriesOptions,
});
export async function examinationsCreateSeries(
  c: Context,
  i: z.output<typeof examinationsCreateSeriesInput>,
) {
  allow(c);
  if (i.rubric && !isShinsa(i.rubric)) fail("BAD_REQUEST");
  if (i.intervalMonths !== 4) fail("BAD_REQUEST");
  const today = await schoolToday(c);
  if (i.firstDate < today || (i.endDate && i.endDate < i.firstDate))
    fail("BAD_REQUEST");
  const id = ulid(),
    plan = { ...i, id, revision: 1 };
  return write(c, "examinations.createSeries", id, [
    guard(
      c,
      "NOT EXISTS(SELECT 1 FROM @exam_series s WHERE NOT (s.end_date IS s.first_date AND NOT EXISTS(SELECT 1 FROM @examination e WHERE e.series_id=s.public_id AND e.state<>'cancelled')) AND first_date<=? AND coalesce(end_date,'9999-12-31')>=?)",
      i.endDate ?? "9999-12-31",
      i.firstDate,
    ),
    stmt(
      c,
      "INSERT INTO @exam_series(public_id,name,first_date,interval_months,end_date,rubric) VALUES(?,?,?,?,?,?)",
      id,
      i.name,
      i.firstDate,
      i.intervalMonths,
      i.endDate ?? null,
      JSON.stringify(shinsa),
    ),
    generateCycles(c, plan, upcoming(plan, today)),
    stmt(c, "SELECT public_id FROM @exam_series WHERE public_id=?", id),
  ]);
}
