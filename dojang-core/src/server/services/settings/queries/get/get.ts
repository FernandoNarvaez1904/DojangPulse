import { type Context, allow, z, settings } from "../../../core";

export const settingsGetInput = z.strictObject({});
export async function settingsGet(
  c: Context,
  i: z.output<typeof settingsGetInput>,
) {
  allow(c, "staff");
  return settings(c);
}
