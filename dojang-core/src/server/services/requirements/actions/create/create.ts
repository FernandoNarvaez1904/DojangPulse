import {
  type Context,
  allow,
  z,
  id,
  name,
  ulid,
  amount,
  stmt,
  write,
} from "../../../core";

export const requirementsCreateInput = z.strictObject({
  name,
  rankId: amount,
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
  i: z.output<typeof requirementsCreateInput>,
) {
  allow(c);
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
