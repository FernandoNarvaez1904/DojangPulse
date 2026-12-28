import { publicId, resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  ulid,
  amount,
  name,
  stmt,
  guard,
  write,
  settings,
} from "../../../core";

const day = z.number().int().min(1).max(7);
export const schedulesCreateInput = z
  .strictObject({
    groupId: publicId,
    name: name.optional(),
    weekday: day.optional(),
    weekdays: z
      .array(day)
      .min(1)
      .max(7)
      .refine((days) => new Set(days).size === days.length)
      .optional(),
    minute: z.number().int().min(0).max(1439),
    duration: amount.max(1440),
    start: z.iso.date(),
    end: z.iso.date().optional(),
  })
  .refine((i) => (i.weekday === undefined) !== (i.weekdays === undefined))
  .refine((i) => !i.end || i.end >= i.start);
export async function schedulesCreate(
  c: Context,
  input: z.output<typeof schedulesCreateInput>,
) {
  allow(c);
  const i = { ...input, groupId: await resolveId(c, "groups", input.groupId) };

  const days = input.weekdays ?? [input.weekday!];
  const mask = days.reduce((bits, d) => bits | (1 << (d - 1)), 0);
  const s = await settings(c),
    key = ulid();
  return write(c, "schedules.create", key, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @groups WHERE id=? AND archived_at IS NULL)",
      i.groupId,
    ),
    stmt(
      c,
      "INSERT INTO @schedule(public_id,group_id,weekday,weekday_mask,start_minute,duration_minutes,timezone,starts_on,ends_on,name) VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING id,public_id",
      key,
      i.groupId,
      Math.min(...days),
      mask,
      i.minute,
      i.duration,
      s.timezone,
      i.start,
      i.end ?? null,
      i.name ?? null,
    ),
  ]);
}
