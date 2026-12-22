import { type Context, allow, z, id, student, page, rows } from "../../../core";

export const medicalGetAccessHistoryInput = z.strictObject({
  studentId: student,
  ...page,
});
export async function medicalGetAccessHistory(
  c: Context,
  i: z.output<typeof medicalGetAccessHistoryInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT * FROM @audit_event WHERE subject=? AND action LIKE 'medical.%' AND id>? ORDER BY id LIMIT ?",
    i.studentId,
    i.after,
    i.limit,
  );
}
