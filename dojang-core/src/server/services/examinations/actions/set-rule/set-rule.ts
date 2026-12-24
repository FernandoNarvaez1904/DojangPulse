import { type Context, z, allow, stmt, write, guard } from "../../../core";
import { publicId, resolveMany } from "../../../identity";
export const examinationsSetRuleInput = z.strictObject({
  from: publicId,
  to: publicId,
  minimumCycles: z.number().int().min(0).max(120),
  revision: z.number().int().nonnegative().default(0),
});
export async function examinationsSetRule(
  c: Context,
  i: z.output<typeof examinationsSetRuleInput>,
) {
  allow(c);
  const [from, to] = (await resolveMany(c, "ranks", [i.from, i.to])) as [
    number,
    number,
  ];
  return write(c, "examinations.setRule", i.to, [
    guard(
      c,
      `EXISTS(SELECT 1 FROM @ranks a JOIN @ranks b ON a.nextRankId=b.id AND b.prevRankId=a.id WHERE a.id=? AND b.id=? AND a.archived_at IS NULL AND b.archived_at IS NULL)`,
      from,
      to,
    ),
    guard(
      c,
      "coalesce((SELECT revision FROM @exam_rule WHERE from_rank=? AND to_rank=?),0)=?",
      from,
      to,
      i.revision,
    ),
    stmt(
      c,
      `INSERT INTO @exam_rule(from_rank,to_rank,minimum_cycles) VALUES(?,?,?) ON CONFLICT(from_rank,to_rank) DO UPDATE SET minimum_cycles=excluded.minimum_cycles,revision=revision+1 RETURNING revision`,
      from,
      to,
      i.minimumCycles,
    ),
  ]);
}
