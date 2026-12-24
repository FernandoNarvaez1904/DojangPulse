import { type Context, z, allow } from "../../../core";
import { sessions } from "../../../views";
import { classFilters } from "../../../browse";
export const meGetClassesInput = z.strictObject({ ...classFilters });
export async function meGetClasses(
  c: Context,
  i: z.output<typeof meGetClassesInput>,
) {
  allow(c, "coach");
  return sessions(c, i, true);
}
