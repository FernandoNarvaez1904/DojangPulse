import {
  type Context,
  allow,
  z,
  student,
  audit,
  one,
  person,
} from "../../../core";

export const medicalGetInput = z.strictObject({ studentId: student });
export async function medicalGet(
  c: Context,
  i: z.output<typeof medicalGetInput>,
) {
  allow(c, "staff");
  if (!c.roles.includes("admin"))
    await one(
      c,
      "SELECT 1 FROM @permission_grant WHERE user_id=? AND permission=?",
      c.userId,
      "medical.read",
    );
  const p = await person(c, i.studentId);
  await audit(c, "medical.read", i.studentId).run();
  return one(
    c,
    "SELECT allergies,conditions,instructions FROM @medical WHERE person_id=?",
    p,
  );
}
