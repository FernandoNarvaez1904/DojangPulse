import { createAuth } from "../lib/auth";
import { type Context, stmt, one, guard, digest, fail, write, z } from "./core";
export async function inviteToken(secret: string, id: string) {
  const bytes = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    bytes.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.sign("HMAC", k, bytes.encode("invite:" + id)),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
export const acceptInput = z.strictObject({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  password: z.string().min(12).max(128).optional(),
  name: z.string().trim().min(1).max(100).optional(),
});
export async function accept(
  c: Context,
  input: z.output<typeof acceptInput>,
  headers: Headers,
) {
  const hash = await digest(input.token);
  const invite = await one(
    c,
    "SELECT * FROM @invitation WHERE role IN ('admin','coach','student','guardian') AND state='pending' AND expires>? AND token_hash=?",
    Date.now(),
    hash,
  );
  const auth = createAuth(c.db, c.config);
  const email = String(invite.email),
    role = String(invite.role);
  const existing = await stmt(
    c,
    "SELECT id FROM @user WHERE lower(email)=?",
    email,
  ).first<{ id: string }>();
  let userId: string;
  if (existing) {
    const session = await auth.api.getSession({ headers });
    if (!session || session.user.id !== existing.id || session.user.banned)
      fail("FORBIDDEN");
    userId = existing.id;
  } else {
    if (!input.password || !input.name) fail("BAD_REQUEST");
    userId = (
      await auth.api.createUser({
        body: { name: input.name!, email, password: input.password! },
      })
    ).user.id;
  }
  const statements = [
    stmt(
      c,
      "UPDATE @invitation SET state='accepted' WHERE id=? AND state='pending' AND expires>? AND token_hash=?",
      String(invite.id),
      Date.now(),
      hash,
    ),
    guard(c),
    stmt(
      c,
      `UPDATE @user SET role=CASE WHEN role IS NULL OR role='user' THEN ? WHEN instr(','||role||',',','||?||',')>0 THEN role ELSE role||','||? END,email_verified=1 WHERE id=? AND lower(email)=? AND coalesce(banned,0)=0`,
      role,
      role,
      role,
      userId,
      email,
    ),
    guard(c),
  ];
  if (role === "student" || role === "coach") {
    statements.push(
      stmt(
        c,
        "UPDATE @persons SET user_id=? WHERE id=? AND archived_at IS NULL AND (user_id IS NULL OR user_id=?) AND (?=0 OR isCoach=1)",
        userId,
        Number(invite.person_id),
        userId,
        Number(role === "coach"),
      ),
      guard(c),
    );
  } else if (role === "guardian") {
    statements.push(
      stmt(
        c,
        "INSERT INTO @guardian_access SELECT ?,l.person_id,l.contact_id FROM @personContact l JOIN @contacts t ON t.id=l.contact_id JOIN @persons p ON p.id=l.person_id WHERE l.person_id=? AND l.contact_id=? AND l.guardian=1 AND t.archived_at IS NULL AND p.archived_at IS NULL",
        userId,
        Number(invite.person_id),
        Number(invite.contact_id),
      ),
      guard(c),
    );
  }
  statements.push(stmt(c, "DELETE FROM @session WHERE user_id=?", userId));
  await write(
    { ...c, userId },
    "accounts.acceptInvitation",
    String(invite.id),
    statements,
  );
  return { accepted: true };
}
