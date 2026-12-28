import { type Context, z, settings, allow } from "../../../core";
export const meGetPortalContextInput = z.strictObject({});
export async function meGetPortalContext(
  c: Context,
  _input: z.output<typeof meGetPortalContextInput>,
) {
  allow(c, "student", "guardian");
  const { name, timezone, locale, correctionHours } = await settings(c);
  return {
    name,
    timezone,
    locale,
    correctionHours,
  };
}
