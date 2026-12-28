import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  ulid,
  amount,
  stmt,
  write,
  settings,
} from "../../../core";

export const schedulesCreateInput = z.strictObject({
  groupId: publicId,
  weekday: z.number().int().min(1).max(7),
  minute: z.number().int().min(0).max(1439),
  duration: amount.max(1440),
  start: z.iso.date(),
  end: z.iso.date().optional(),
});
export async function schedulesCreate(
  c: Context,
  input: z.output<typeof schedulesCreateInput>,
) {
  allow(c);
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

  const s = await settings(c),
    key = ulid();
  return write(c, "schedules.create", key, [
    stmt(
      c,
      "INSERT INTO @schedule(public_id,group_id,weekday,start_minute,duration_minutes,timezone,starts_on,ends_on) VALUES(?,?,?,?,?,?,?,?) RETURNING id,public_id",
      key,
      i.groupId,
      i.weekday,
      i.minute,
      i.duration,
      s.timezone,
      i.start,
      i.end ?? null,
    ),
  ]);
}
