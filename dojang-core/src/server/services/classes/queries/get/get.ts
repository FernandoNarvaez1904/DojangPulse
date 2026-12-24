import { publicId } from "../../../identity";
import { type Context, allow, z, lesson } from "../../../core";

export const classesGetInput = z.strictObject({ classId: publicId });
export async function classesGet(
  c: Context,
  i: z.output<typeof classesGetInput>,
) {
  allow(c, "coach", "staff");
  const { window_id, ...data } = await lesson(c, i.classId);
  return data;
}
