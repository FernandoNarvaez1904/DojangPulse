import { type Context, z, id } from "../../../core";
import { self } from "../../../checkin";
export const attendanceSelfCheckInInput = z.strictObject({
  classToken: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}\.[A-Z0-9]{26}\.\d+\.[A-Za-z0-9+/]{43}=$/),
  idempotencyKey: id,
});
export async function attendanceSelfCheckIn(
  c: Context,
  i: z.output<typeof attendanceSelfCheckInInput>,
) {
  return self(c, i.classToken, i.idempotencyKey);
}
