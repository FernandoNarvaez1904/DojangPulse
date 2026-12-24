import { studentInput } from "../../../student-input";
import { resolveId } from "../../../identity";
import {
  type Context,
  allow,
  z,
  ulid,
  stmt,
  guard,
  write,
  fail,
} from "../../../core";

export const studentsCreateInput = studentInput;
export async function studentsCreate(
  c: Context,
  input: z.output<typeof studentsCreateInput>,
) {
  allow(c, "staff");
  const i = { ...input, rankId: await resolveId(c, "ranks", input.rankId) };

  if (i.birthDate > new Date().toISOString().slice(0, 10)) fail("BAD_REQUEST");
  const key = ulid();
  for (let attempt = 0; ; attempt++)
    try {
      return (
        await write(c, "students.create", key, [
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
            0,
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
