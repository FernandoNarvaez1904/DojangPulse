import { eligibility } from "../../../academic";
import { type Context, z, student, page, rows, linked } from "../../../core";

export const meGetProgressInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function meGetProgress(
  c: Context,
  i: z.output<typeof meGetProgressInput>,
) {
  const person = await linked(c, i.studentId);
  // Keep recorded evaluations from earlier belts. Merge only identical pending
  // goals across paths (e.g. first Poom and Dan), never their actual scores.
  const pageRows = await rows(
    c,
    `
    WITH goals AS (
      SELECT r.id,r.public_id requirementId,r.name,r.levelNeeded,r.unit,a.level,
        t.id target,t.name belt,
        CASE WHEN x.target IS NULL THEN 0 ELSE 1 END currentGoal
      FROM @persons p
      JOIN @rankRequirement r ON r.archived_at IS NULL
      JOIN @ranks t ON t.id=r.rankId AND t.archived_at IS NULL
      LEFT JOIN @rank_path x ON x.source=p.currentRank AND x.target=t.id
      LEFT JOIN @rankRequirementPerson a ON a.person_id=p.id AND a.requirement_id=r.id
      WHERE p.id=? AND (x.target IS NOT NULL OR a.id IS NOT NULL)
    ), grouped AS (
      SELECT min(id) goalId,group_concat(belt,' / ') belts,currentGoal
      FROM goals
      GROUP BY name,unit,levelNeeded,currentGoal,
        CASE WHEN level IS NOT NULL OR unit NOT IN ('level','repetitions') THEN id END
    ), numbered AS (
      SELECT row_number() OVER (ORDER BY g.currentGoal DESC,g.id) id,
        g.requirementId,g.name,g.levelNeeded,g.unit,g.level,g.target,g.currentGoal,b.belts
      FROM grouped b JOIN goals g ON g.id=b.goalId
    )
    SELECT * FROM numbered WHERE id>? ORDER BY id LIMIT ?`,
    person,
    c.position ?? 0,
    i.limit + 1,
  );
  // Use the same automatic attendance and time totals as the exam check.
  const targets = new Set(
    pageRows
      .filter(
        (r) =>
          r.currentGoal && !["level", "repetitions"].includes(String(r.unit)),
      )
      .map((r) => Number(r.target)),
  );
  for (const target of targets) {
    const result = await eligibility(c, person, target);
    for (const goal of result.requirements) {
      const row = pageRows.find((r) => r.requirementId === goal.public_id);
      if (row && goal.unit !== "level" && goal.unit !== "repetitions")
        row.level = goal.value;
    }
  }
  return pageRows;
}
