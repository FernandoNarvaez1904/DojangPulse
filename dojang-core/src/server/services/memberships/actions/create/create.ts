import {
  type Context,
  allow,
  z,
  id,
  name,
  student,
  ulid,
  amount,
  stmt,
  write,
  settings,
  person,
} from "../../../core";

export const membershipsCreateInput = z.strictObject({
  studentId: student,
  plan: name,
  fee: amount,
  start: z.iso.date(),
  end: z.iso.date().optional(),
});
export async function membershipsCreate(
  c: Context,
  i: z.output<typeof membershipsCreateInput>,
) {
  allow(c, "staff");
  const s = await settings(c);
  return write(c, "memberships.create", i.studentId, [
    stmt(
      c,
      "INSERT INTO @membership(public_id,person_id,plan,monthly_fee_minor,currency,starts_on,ends_on) VALUES(?,?,?,?,?,?,?) RETURNING id,public_id",
      ulid(),
      await person(c, i.studentId),
      i.plan,
      i.fee,
      s.currency,
      i.start,
      i.end ?? null,
    ),
  ]);
}
