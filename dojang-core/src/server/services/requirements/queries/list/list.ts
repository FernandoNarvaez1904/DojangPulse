import { type Context, allow, z, amount, rows } from "../../../core";

export const requirementsListInput = z.strictObject({ rankId: amount });
export async function requirementsList(
  c: Context,
  i: z.output<typeof requirementsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @rankRequirement WHERE rankId=? AND archived_at IS NULL",
    i.rankId,
  );
}
