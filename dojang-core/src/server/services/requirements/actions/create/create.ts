import { rankCode } from "../../../../../ranks";
import { resolveId } from "../../../identity";
import { type Context, allow, z, name, ulid, stmt, write } from "../../../core";

export const requirementsCreateInput = z.strictObject({
  name,
  rankId: rankCode,
  level: z.number().int().nonnegative(),
  unit: z.enum([
    "days",
    "months",
    "minutes",
    "level",
    "repetitions",
    "classes",
  ]),
});
export async function requirementsCreate(
  c: Context,
  input: z.output<typeof requirementsCreateInput>,
) {
  allow(c);
  const i = { ...input, rankId: await resolveId(c, "ranks", input.rankId) };

  const key = ulid();
  return write(c, "requirements.create", key, [
    stmt(
      c,
      "INSERT INTO @rankRequirement(public_id,name,rankId,levelNeeded,unit,isTimeRequired) VALUES(?,?,?,?,?,?) RETURNING id,public_id",
      key,
      i.name,
      i.rankId,
      i.level,
      i.unit,
      Number(["days", "months", "minutes"].includes(i.unit)),
    ),
  ]);
}
