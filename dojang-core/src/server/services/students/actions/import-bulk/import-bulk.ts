import {
  type Context,
  z,
  settings,
  allow,
  id,
  stmt,
  guard,
  write,
  ulid,
  fail,
  digest,
} from "../../../core";
import { studentInput } from "../../../student-input";
export const studentsImportBulkInput = z.strictObject({
  students: z.array(studentInput).min(1).max(50),
  idempotencyKey: id,
});
export async function studentsImportBulk(
  c: Context,
  i: z.output<typeof studentsImportBulkInput>,
) {
  allow(c);

  const hash = await digest(JSON.stringify(i.students));
  async function previous() {
    const row = await stmt(
      c,
      "SELECT digest,result FROM @idempotency_key WHERE actor=? AND operation='students.importBulk' AND key=?",
      c.userId,
      i.idempotencyKey,
    ).first<{ digest: string; result: string }>();
    if (!row) return;
    if (row.digest !== hash) fail();
    return { studentIds: JSON.parse(row.result) as string[] };
  }
  const saved = await previous();
  if (saved) return saved;
  if (
    i.students.some((s) => s.birthDate > new Date().toISOString().slice(0, 10))
  )
    fail("BAD_REQUEST");
  const school = await settings(c);
  const batch = JSON.stringify(i.students.map((s) => ({ ...s, key: ulid() })));
  const ids = `SELECT r.student_id FROM json_each(?) j JOIN @persons p ON p.public_id=json_extract(j.value,'$.key') JOIN @registration r ON r.person_id=p.id ORDER BY j.key`;
  try {
    const result = await write(c, "students.importBulk", ulid(), [
      stmt(
        c,
        `INSERT INTO @persons(public_id,firstName,lastName,birthDate,height,weight,phone,email,address,currentRank,isCoach)
 SELECT json_extract(j.value,'$.key'),json_extract(j.value,'$.firstName'),json_extract(j.value,'$.lastName'),json_extract(j.value,'$.birthDate'),json_extract(j.value,'$.height'),json_extract(j.value,'$.weight'),json_extract(j.value,'$.phone'),json_extract(j.value,'$.email'),json_extract(j.value,'$.address'),r.id,0
 FROM json_each(?) j JOIN @ranks r ON r.code=json_extract(j.value,'$.rankId') AND r.archived_at IS NULL`,
        batch,
      ),
      guard(c, "changes()=?", i.students.length),
      stmt(
        c,
        `INSERT INTO @membership(public_id,person_id,plan,monthly_fee_minor,currency,starts_on,ends_on)
 SELECT p.initial_membership,p.id,json_extract(j.value,'$.membership.plan'),json_extract(j.value,'$.membership.fee'),?,json_extract(j.value,'$.membership.start'),json_extract(j.value,'$.membership.end')
 FROM json_each(?) j JOIN @persons p ON p.public_id=json_extract(j.value,'$.key')`,
        school.currency,
        batch,
      ),
      guard(c, "changes()=?", i.students.length),
      stmt(
        c,
        `INSERT INTO @idempotency_key(actor,operation,key,digest,result) SELECT ?,'students.importBulk',?,?,json_group_array(student_id) FROM (${ids})`,
        c.userId,
        i.idempotencyKey,
        hash,
        batch,
      ),
      stmt(c, ids, batch),
    ]);
    return { studentIds: result.map((r) => String(r.student_id)) };
  } catch (error) {
    const replay = await previous();
    if (replay) return replay;
    throw error;
  }
}
