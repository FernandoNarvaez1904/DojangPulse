import {
  type Context,
  type Row,
  fail,
  digest,
  stmt,
  guard,
  write,
  one,
  person,
  lesson,
  settings,
} from "./core";
const encode = new TextEncoder();
async function key(c: Context) {
  const secret = c.config.CLASS_QR_SECRET ?? fail("SERVICE_UNAVAILABLE");
  return crypto.subtle.importKey(
    "raw",
    encode.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export async function issue(c: Context, s: Row) {
  if (!s.window_id || s.state !== "active") fail();
  const slot = Math.floor(Date.now() / 30000);
  const payload = [s.public_id, s.window_id, slot].join(".");
  const mac = await crypto.subtle.sign(
    "HMAC",
    await key(c),
    encode.encode(payload),
  );
  const token =
    payload + "." + btoa(String.fromCharCode(...new Uint8Array(mac)));
  return {
    token,
    url: c.config.BETTER_AUTH_URL + "/#class=" + encodeURIComponent(token),
    expiresAt: (slot + 1) * 30000,
  };
}
export async function self(c: Context, token: string, requestKey: string) {
  if (!c.roles.includes("student")) fail("FORBIDDEN");
  const [session, window, slot, signature] = token.split(".");
  if (
    !session ||
    !window ||
    !signature ||
    Number(slot) !== Math.floor(Date.now() / 30000)
  )
    fail("FORBIDDEN");
  const valid = await crypto.subtle.verify(
    "HMAC",
    await key(c),
    Uint8Array.from(atob(signature!), (ch) => ch.charCodeAt(0)),
    encode.encode([session, window, slot].join(".")),
  );
  if (!valid) fail("FORBIDDEN");
  const s = await one(
    c,
    "SELECT * FROM @classSession WHERE public_id=? AND window_id=? AND state='active'",
    session!,
    window!,
  );
  const p = await one(
    c,
    "SELECT student_id FROM @persons JOIN @registration ON id=person_id WHERE user_id=? AND archived_at IS NULL",
    c.userId,
  );
  return record(
    c,
    s,
    [{ studentId: String(p.student_id), status: "present" }],
    "class_qr",
    Number(slot),
    requestKey,
  );
}
type Mark = { studentId: string; status: string };
export async function record(
  c: Context,
  s: Row,
  marks: Mark[],
  method: string,
  slot?: number,
  requestKey?: string,
) {
  if (
    s.state !== "active" ||
    new Set(marks.map((x) => x.studentId)).size !== marks.length
  )
    fail();
  const statements = [
    guard(
      c,
      "EXISTS(SELECT 1 FROM @classSession WHERE id=? AND state='active' AND (? IS NULL OR (window_id=? AND unixepoch()/30=?)))",
      Number(s.id),
      slot ?? null,
      s.window_id ?? null,
      slot ?? null,
    ),
  ];
  // Validate the entire roster and write in one D1 batch, independent of class size.
  const payload = JSON.stringify(marks);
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
WHERE (a.id IS NULL OR a.status=json_extract(m.value,'$.status'))
AND (?<>'class_qr' OR p.user_id=?))=?`,
      payload,
      Number(s.id),
      method,
      c.userId,
      marks.length,
    ),
    stmt(
      c,
      `INSERT INTO @attendance(session_id,person_id,status,method,recorded_by,recorded_at)
SELECT ?,r.person_id,json_extract(m.value,'$.status'),?,?,? FROM json_each(?) m
JOIN @registration r ON r.student_id=json_extract(m.value,'$.studentId')
WHERE 1 ON CONFLICT(session_id,person_id) DO NOTHING RETURNING status,recorded_at`,
      Number(s.id),
      method,
      c.userId,
      Date.now(),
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
  return {
    studentId: m.studentId,
    status: m.status,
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
        "INSERT INTO @attendance_revision(attendance_id,previous,current,actor,reason,recorded_at) SELECT id,status,?,?,?,? FROM @attendance WHERE session_id=? AND person_id=? AND revision=? AND status<>?",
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
        "UPDATE @attendance SET status=?,revision=revision+1 WHERE session_id=? AND person_id=? RETURNING revision",
        i.status,
        Number(s.id),
        p,
      ),
    ],
    i.reason,
  );
}
