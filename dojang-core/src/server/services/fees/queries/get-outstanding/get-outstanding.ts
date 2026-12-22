import { type Context, allow, z, id, page, rows } from "../../../core";

export const feesGetOutstandingInput = z.strictObject({ ...page });
export async function feesGetOutstanding(
  c: Context,
  i: z.output<typeof feesGetOutstandingInput>,
) {
  allow(c, "staff");
  return rows(
    c,
    "SELECT b.*,r.student_id FROM @balance b JOIN @membership m ON m.id=b.membership_id JOIN @registration r ON r.person_id=m.person_id WHERE b.outstanding>0 AND b.id>? ORDER BY b.id LIMIT ?",
    i.after,
    i.limit,
  );
}
