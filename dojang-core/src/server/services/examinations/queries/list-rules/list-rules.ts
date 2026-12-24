import { type Context, z, allow, rows } from "../../../core";
import { ordered, order } from "../../../browse";
export const examinationsListRulesInput = z.strictObject({ ...ordered });
export async function examinationsListRules(
  c: Context,
  i: z.output<typeof examinationsListRulesInput>,
) {
  allow(c, "staff", "coach");
  return rows(
    c,
    `SELECT from_rank,to_rank,minimum_cycles,revision FROM @exam_rule ORDER BY from_rank ${order(i.sort)},to_rank LIMIT ? OFFSET ?`,
    i.limit + 1,
    c.position ?? 0,
  );
}
