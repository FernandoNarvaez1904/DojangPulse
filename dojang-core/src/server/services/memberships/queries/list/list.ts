import { range, dates, order } from "../../../browse";
import { type Context, allow, z, student, rows, person } from "../../../core";

export const membershipsListInput = z.strictObject({
  ...range,
  studentId: student,
  paused: z.boolean().optional(),
});
export async function membershipsList(
  c: Context,
  i: z.output<typeof membershipsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    `SELECT * FROM @membership WHERE person_id=? AND coalesce(ends_on,'9999-12-31')>=? AND starts_on<=? AND (? IS NULL OR paused=?) ORDER BY starts_on ${order(i.sort)},id ${order(i.sort)} LIMIT ? OFFSET ?`,
    await person(c, i.studentId),
    ...dates(i),
    i.paused === undefined ? null : Number(i.paused),
    Number(i.paused ?? false),
    i.limit + 1,
    c.position ?? 0,
  );
}
