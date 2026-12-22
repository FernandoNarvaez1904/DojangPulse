import { type Context, allow, z, id, rows } from "../../../core";

export const auditGetOperationInput = z.strictObject({ id });
export async function auditGetOperation(
  c: Context,
  i: z.output<typeof auditGetOperationInput>,
) {
  allow(c);
  return rows(
    c,
    "SELECT * FROM @audit_event WHERE operation_id=? ORDER BY id",
    i.id,
  );
}
