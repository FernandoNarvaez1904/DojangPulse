import { type Context, allow, z, id, lesson } from "../../../core";

export const classesGetInput = z.strictObject({ classId: id });
export async function classesGet(
  c: Context,
  i: z.output<typeof classesGetInput>,
) {
  allow(c, "coach", "staff");
  const { window_id, ...data } = await lesson(c, i.classId);
  return data;
}
