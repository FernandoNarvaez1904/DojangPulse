import {
  type Context,
  z,
  allow,
  student,
  person,
  settings,
  write,
  stmt,
  guard,
  one,
  fail,
  ulid,
} from "../../../core";
import { publicId, resolveId } from "../../../identity";
import { notice, validateTransition } from "../../../exam";
import { schoolToday } from "../../../exam-calendar";
export const examinationsRegisterInput = z.strictObject({
  examId: publicId,
  studentId: student,
  to: publicId,
  membershipId: publicId.optional(),
});
export async function examinationsRegister(
  c: Context,
  i: z.output<typeof examinationsRegisterInput>,
) {
  allow(c, "staff");
  const p = await person(c, i.studentId),
    to = await resolveId(c, "ranks", i.to);
  const exam = await one(
    c,
    "SELECT * FROM @examination WHERE public_id=? AND state='scheduled'",
    i.examId,
  );
  const from = await one(
    c,
    "SELECT r.id,r.nextRankId FROM @ranks r JOIN @persons p ON r.id=p.currentRank WHERE p.id=? AND p.isCoach=0 AND r.archived_at IS NULL",
    p,
  );
  validateTransition(
    from,
    await one(
      c,
      "SELECT id,prevRankId FROM @ranks WHERE id=? AND archived_at IS NULL",
      to,
    ),
  );
  if (Boolean(exam.fee_minor) !== Boolean(i.membershipId)) fail("BAD_REQUEST");
  const feeId = i.membershipId ? ulid() : null;
  const today = await schoolToday(c);
  return write(c, "examinations.register", i.examId, [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @examination WHERE public_id=? AND state='scheduled' AND revision=? AND date>=?)",
      i.examId,
      Number(exam.revision),
      today,
    ),
    ...(i.membershipId
      ? [
          stmt(
            c,
            `INSERT INTO @fee(public_id,membership_id,period,due_on,amount_minor,source)
 SELECT ?,m.id,substr(e.date,1,7),e.date,e.fee_minor,? FROM @membership m JOIN @examination e ON e.public_id=?
 WHERE m.public_id=? AND m.person_id=? AND m.currency=? AND m.starts_on<=e.date AND (m.ends_on IS NULL OR m.ends_on>=e.date) AND m.paused=0`,
            feeId,
            "exam:" + i.examId + ":" + feeId,
            i.examId,
            i.membershipId,
            p,
            (await settings(c)).currency,
          ),
          guard(c),
        ]
      : []),
    stmt(
      c,
      `INSERT INTO @exam_candidate(exam_id,student_id,from_rank,to_rank,fee_id)
 SELECT ?,p.id,p.currentRank,t.id,(SELECT id FROM @fee WHERE public_id=?) FROM @persons p JOIN @ranks r ON r.id=p.currentRank JOIN @ranks t ON t.id=?
 WHERE p.id=? AND p.archived_at IS NULL AND p.currentRank=? AND r.archived_at IS NULL AND t.archived_at IS NULL AND (r.nextRankId IS NULL OR r.nextRankId=t.id) AND (t.prevRankId IS NULL OR t.prevRankId=r.id)`,
      i.examId,
      feeId,
      to,
      p,
      Number(from.id),
    ),
    guard(c),
    notice(c, i.examId, "registered", p),
    stmt(c, "SELECT ? AS feeId", feeId),
  ]);
}
