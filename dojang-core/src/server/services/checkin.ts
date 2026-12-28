import {
  type Context,
  type Row,
  fail,
  digest,
  stmt,
  guard,
  write,
  person,
  lesson,
  settings,
} from "./core";
type Mark = { studentId: string; status: string };
export async function record(
  c: Context,
  s: Row,
  marks: Mark[],
  method: "manual" | "student_qr" | "barcode",
  requestKey?: string,
  cardToken?: string,
) {
  if (
    s.state !== "active" ||
    new Set(marks.map((x) => x.studentId)).size !== marks.length
  )
    fail();
  const now = Date.now();
  const autoLate =
    method !== "manual" &&
    now > Number(s.start_time) + (await settings(c)).lateMinutes * 60000;
  const statements = [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @classSession WHERE id=? AND state='active' AND end_time>?)",
      Number(s.id),
      now + 300000,
    ),
  ];
  if (cardToken)
    statements.push(
      guard(
        c,
        "EXISTS(SELECT 1 FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE r.student_id=? AND p.card_token=?)",
        marks[0]!.studentId,
        cardToken,
      ),
    );
  // Validate the entire roster and write in one D1 batch, independent of class size.
  const payload = JSON.stringify(
    marks.map((m) => ({
      ...m,
      status: m.status === "late" ? "present" : m.status,
      late: Number(autoLate || m.status === "late"),
    })),
  );
  if (requestKey) {
    const fingerprint = await digest(
      JSON.stringify([s.public_id, method, marks]),
    );
    statements.push(
      stmt(
        c,
        "INSERT INTO @idempotency_key(actor,operation,key,digest) VALUES(?,'attendance',?,?) ON CONFLICT(actor,operation,key) DO NOTHING",
        c.userId,
        requestKey,
        fingerprint,
      ),
      guard(
        c,
        "EXISTS(SELECT 1 FROM @idempotency_key WHERE actor=? AND operation='attendance' AND key=? AND digest=?)",
        c.userId,
        requestKey,
        fingerprint,
      ),
    );
  }
  statements.push(
    guard(
      c,
      `(SELECT count(*) FROM json_each(?) m
JOIN @registration r ON r.student_id=json_extract(m.value,'$.studentId')
JOIN @persons p ON p.id=r.person_id AND p.archived_at IS NULL
JOIN @class_roster cr ON cr.person_id=p.id AND cr.session_id=?
LEFT JOIN @attendance a ON a.session_id=cr.session_id AND a.person_id=cr.person_id
WHERE (json_extract(m.value,'$.status')='present' OR NOT EXISTS(SELECT 1 FROM @absence_request q WHERE q.person_id=p.id AND q.session_id=cr.session_id AND q.decision IS NULL))
AND (a.id IS NULL OR (a.status=json_extract(m.value,'$.status') AND (? OR a.late=json_extract(m.value,'$.late'))))
)=?`,
      payload,
      Number(s.id),
      Number(method !== "manual"),
      marks.length,
    ),
    stmt(
      c,
      `INSERT INTO @attendance(session_id,person_id,status,late,method,recorded_by,recorded_at)
SELECT ?,r.person_id,json_extract(m.value,'$.status'),json_extract(m.value,'$.late'),?,?,? FROM json_each(?) m
JOIN @registration r ON r.student_id=json_extract(m.value,'$.studentId')
WHERE 1 ON CONFLICT(session_id,person_id) DO NOTHING RETURNING status,recorded_at`,
      Number(s.id),
      method,
      c.userId,
      now,
      payload,
    ),
  );
  const saved = await write(
    c,
    "attendance." + method,
    String(s.public_id),
    statements,
  );
  if (marks.length > 1) return { count: marks.length };
  const m = marks[0]!;
  const existing = saved.length
    ? null
    : await stmt(
        c,
        "SELECT late FROM @attendance a JOIN @registration r ON r.person_id=a.person_id WHERE session_id=? AND student_id=?",
        Number(s.id),
        m.studentId,
      ).first<{ late: number }>();
  return {
    studentId: m.studentId,
    status: (existing ? existing.late : autoLate) ? "late" : m.status,
    result: saved.length ? "recorded" : "already_recorded",
  };
}
export async function correct(
  c: Context,
  i: {
    classId: string;
    studentId: string;
    status: string;
    reason: string;
    revision: number;
  },
) {
  const s = await lesson(c, i.classId),
    p = await person(c, i.studentId);
  if (
    s.state !== "active" &&
    (s.state !== "completed" ||
      Date.now() >
        Number(s.end_time) + (await settings(c)).correctionHours * 3600000)
  )
    fail();
  return write(
    c,
    "attendance.correct",
    i.studentId,
    [
      stmt(
        c,
        "INSERT INTO @attendance_revision(attendance_id,previous,current,actor,reason,recorded_at) SELECT id,CASE WHEN late=1 THEN 'late' ELSE status END,?,?,?,? FROM @attendance WHERE session_id=? AND person_id=? AND revision=? AND (CASE WHEN late=1 THEN 'late' ELSE status END)<>?",
        i.status,
        c.userId,
        i.reason,
        Date.now(),
        Number(s.id),
        p,
        i.revision,
        i.status,
      ),
      guard(c),
      stmt(
        c,
        "UPDATE @attendance SET status=?,late=?,revision=revision+1 WHERE session_id=? AND person_id=? RETURNING revision",
        i.status === "late" ? "present" : i.status,
        Number(i.status === "late"),
        Number(s.id),
        p,
      ),
    ],
    i.reason,
  );
}
