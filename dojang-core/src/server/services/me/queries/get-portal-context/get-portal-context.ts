import { type Context, z, settings, rows, allow } from "../../../core";
export const meGetPortalContextInput = z.strictObject({});
export async function meGetPortalContext(
  c: Context,
  _input: z.output<typeof meGetPortalContextInput>,
) {
  allow(c, "coach", "student", "guardian");
  const { name, timezone, locale, currency, precision, correctionHours } =
    await settings(c);
  const [coach] = c.roles.includes("coach")
    ? await rows(
        c,
        "SELECT student_id FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE user_id=? AND isCoach=1 AND archived_at IS NULL",
        c.userId,
      )
    : [];
  return {
    name,
    timezone,
    locale,
    currency,
    precision,
    correctionHours,
    coachId: coach?.student_id ?? null,
  };
}
