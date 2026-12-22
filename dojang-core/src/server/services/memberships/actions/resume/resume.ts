import {
  type Context,
  allow,
  z,
  id,
  amount,
  stmt,
  guard,
  write,
} from "../../../core";

export const membershipsResumeInput = z.strictObject({ id: amount });
export async function membershipsResume(
  c: Context,
  i: z.output<typeof membershipsResumeInput>,
) {
  allow(c, "staff");
  return write(c, "memberships.resume", String(i.id), [
    stmt(c, "UPDATE @membership SET paused=0 WHERE id=?", i.id),
    guard(c),
  ]);
}
