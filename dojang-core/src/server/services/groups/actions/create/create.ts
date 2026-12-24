import { type Context, allow, z, name, ulid, stmt } from "../../../core";
import type { Row } from "../../../core";
export const groupsCreateInput = z.strictObject({ name });
export async function groupsCreate(
  c: Context,
  i: z.output<typeof groupsCreateInput>,
) {
  allow(c);
  const key = ulid();
  const [r] = await c.db.$client.batch<Row>([
    stmt(
      c,
      "INSERT INTO @groups(name,public_id) VALUES(?,?) RETURNING id,public_id,name",
      i.name,
      key,
    ),
    stmt(
      c,
      "INSERT INTO @audit_event(actor_id,action,record_id,operation_id,request_id,subject) SELECT ?,'groups.create',id,?,?,public_id FROM @groups WHERE public_id=?",
      c.userId,
      ulid(),
      c.requestId,
      key,
    ),
  ]);
  return r!.results[0];
}
