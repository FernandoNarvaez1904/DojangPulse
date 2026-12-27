import { rankCode } from "../../../../../ranks";
import { resolveId } from "../../../identity";
import {
  assigned,
  eligibility,
  promotionGuard,
  creditCycles,
} from "../../../academic";
import {
  type Context,
  one,
  fail,
  allow,
  z,
  name,
  student,
  ulid,
  stmt,
  guard,
  write,
  person,
} from "../../../core";

export const promotionsCompleteInput = z.strictObject({
  studentId: student,
  coachId: student,
  from: rankCode,
  to: rankCode,
  passed: z.boolean(),
  observations: name.optional(),
});
export async function promotionsComplete(
  c: Context,
  input: z.output<typeof promotionsCompleteInput>,
) {
  allow(c, "coach");
  const i = {
    ...input,
    from: await resolveId(c, "ranks", input.from),
    to: await resolveId(c, "ranks", input.to),
  };

  const p = await person(c, i.studentId);
  await assigned(c, p);
  if (!c.roles.includes("admin")) {
    await one(
      c,
      "SELECT 1 FROM @persons WHERE id=? AND user_id=?",
      await person(c, i.coachId),
      c.userId,
    );
    await one(
      c,
      "SELECT 1 FROM @permission_grant WHERE user_id=? AND permission='promotions.approve'",
      c.userId,
    );
  }
  const evaluation = await eligibility(c, p, i.to);
  if (i.passed && !evaluation.eligible) fail();

  const id = ulid();
  return write(c, "promotions.complete", i.studentId, [
    promotionGuard(c, i.from, i.to, i.passed, evaluation),
    guard(
      c,
      `NOT EXISTS(SELECT 1 FROM @exam_candidate a JOIN @examination e ON e.public_id=a.exam_id
      WHERE a.student_id=? AND a.from_rank=? AND a.to_rank=? AND e.state<>'cancelled' AND e.date=?)`,
      p,
      i.from,
      i.to,
      evaluation.asOf,
    ),
    stmt(
      c,
      "INSERT INTO @rankPromotion(public_id,studentId,coachId,fromRank,toRank,success,observations) SELECT ?,id,?,?,?,?,? FROM @persons WHERE id=? AND currentRank=?",
      id,
      await person(c, i.coachId),
      i.from,
      i.to,
      Number(i.passed),
      i.observations ?? null,
      p,
      i.from,
    ),
    guard(c),
    creditCycles(c, id, evaluation),
  ]);
}
