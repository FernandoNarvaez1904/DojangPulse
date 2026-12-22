import { type Context, allow, z, student, rows, person } from "../../../core";

export const membershipsListInput = z.strictObject({ studentId: student });
export async function membershipsList(
  c: Context,
  i: z.output<typeof membershipsListInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT * FROM @membership WHERE person_id=?",
    await person(c, i.studentId),
  );
}
