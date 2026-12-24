import { type Context, z, student, one, linked } from "../../../core";

export const studentsGetInput = z.strictObject({ studentId: student });
export async function studentsGet(
  c: Context,
  i: z.output<typeof studentsGetInput>,
) {
  return one(
    c,
    "SELECT ? AS studentId, firstName,lastName,birthDate,currentRank,height,weight,email,phone,address,revision FROM @persons WHERE id=?",
    i.studentId,
    await linked(c, i.studentId),
  );
}
