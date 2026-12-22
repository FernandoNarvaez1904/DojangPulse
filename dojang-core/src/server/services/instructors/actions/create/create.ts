import {
  type Context,
  allow,
  z,
  id,
  name,
  ulid,
  amount,
  stmt,
  guard,
  write,
  fail,
} from "../../../core";

export const instructorsCreateInput = z.strictObject({
  firstName: name,
  lastName: name,
  birthDate: z.iso.date(),
  height: amount.optional(),
  weight: amount.optional(),
  phone: name.optional(),
  email: z.email().optional(),
  address: name.optional(),
  rankId: amount,
});
export async function instructorsCreate(
  c: Context,
  i: z.output<typeof instructorsCreateInput>,
) {
  allow(c);
  if (i.birthDate > new Date().toISOString().slice(0, 10)) fail("BAD_REQUEST");
  const key = ulid();
  for (let attempt = 0; ; attempt++)
    try {
      return (
        await write(c, "instructors.create", key, [
          stmt(
            c,
            "INSERT INTO @persons(public_id,firstName,lastName,birthDate,height,weight,phone,email,address,currentRank,isCoach) SELECT ?,?,?,?,?,?,?,?,?,id,? FROM @ranks WHERE id=? AND archived_at IS NULL",
            key,
            i.firstName,
            i.lastName,
            i.birthDate,
            i.height ?? null,
            i.weight ?? null,
            i.phone ?? null,
            i.email ?? null,
            i.address ?? null,
            1,
            i.rankId,
          ),
          guard(c),
          stmt(
            c,
            "SELECT student_id,public_id FROM @registration JOIN @persons ON person_id=id WHERE public_id=?",
            key,
          ),
        ])
      )[0];
    } catch (e) {
      if (attempt >= 2 || !String(e).includes("registration.student_id"))
        throw e;
    }
}
