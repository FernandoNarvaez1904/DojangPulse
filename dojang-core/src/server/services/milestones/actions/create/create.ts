import {
  type Context,
  z,
  name,
  allow,
  write,
  guard,
  stmt,
  fail,
  ulid,
} from "../../../core";
import { metric, windowUnit } from "../../../milestone";
import { publicId, resolveId } from "../../../identity";
import { examDate } from "../../../exam-calendar";
export const milestonesCreateInput = z.strictObject({
  name,
  metric,
  target: z.number().int().positive().max(1000000),
  requirementId: publicId.optional(),
  window: windowUnit,
  length: z.number().int().min(1).max(3650),
  startsOn: examDate,
  repeatable: z.boolean(),
});
export async function milestonesCreate(
  c: Context,
  i: z.output<typeof milestonesCreateInput>,
) {
  allow(c);
  const linkedMetric = i.metric === "level" || i.metric === "repetitions";
  if (
    linkedMetric !== !!i.requirementId ||
    (i.metric === "attendancePercent" && i.target > 100) ||
    (i.metric === "manual" && i.target !== 1) ||
    (i.window !== "days" && i.length > 36)
  )
    fail("BAD_REQUEST");
  const key = ulid(),
    requirement = i.requirementId
      ? await resolveId(c, "rankRequirement", i.requirementId)
      : null;
  return write(c, "milestones.create", key, [
    ...(linkedMetric
      ? [
          guard(
            c,
            "EXISTS(SELECT 1 FROM @rankRequirement WHERE id=? AND unit=? AND archived_at IS NULL)",
            requirement,
            i.metric,
          ),
        ]
      : []),
    stmt(
      c,
      "INSERT INTO @milestone(public_id,name,metric,target,requirement_id,window,length,starts_on,repeatable) VALUES(?,?,?,?,?,?,?,?,?) RETURNING public_id",
      key,
      i.name,
      i.metric,
      i.target,
      requirement,
      i.window,
      i.length,
      i.startsOn,
      Number(i.repeatable),
    ),
  ]);
}
