import { type Context, allow, z } from "../../../core";
import { sessions, filters } from "../../../views";
export const classesListInput = filters();
export async function classesList(
  c: Context,
  i: z.output<typeof classesListInput>,
) {
  allow(c, "staff");
  return sessions(c, i, false);
}
