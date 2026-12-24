import { rows, stmt, type Context, z } from "./core";
import { publicId } from "./identity";

const messages = {
  registered: "Se ha confirmado una inscripción a examen.",
  moved: "Se ha cambiado la fecha de un examen.",
  cancelled: "Se ha cancelado un examen.",
  withdrawn: "Se ha retirado una inscripción a examen.",
  result: "Ya está disponible el resultado de un examen.",
  correction: "Se ha registrado una corrección a un resultado.",
};
const payload = z.object({
  id: publicId,
  student: z.number().int(),
  event: z.enum([
    "registered",
    "moved",
    "cancelled",
    "withdrawn",
    "result",
    "correction",
  ]),
});

export async function notifyExam(
  c: Context,
  raw: unknown,
  send: (email: string, text: string) => Promise<unknown>,
) {
  const { id, student, event } = payload.parse(raw);
  const exam = await stmt(
    c,
    `SELECT e.date,e.state,a.student_id,pc.id corrected FROM @examination e
    LEFT JOIN @exam_candidate a ON a.exam_id=e.public_id AND a.student_id=?
    LEFT JOIN @promotion_correction pc ON pc.promotion_id=a.promotion_id WHERE e.public_id=?`,
    student,
    id,
  ).first();
  if (
    !exam ||
    (event === "withdrawn" ? exam.student_id : !exam.student_id) ||
    (event !== "cancelled" && exam.state === "cancelled") ||
    (event === "result" && exam.corrected)
  )
    return;
  const recipients = await rows(
    c,
    `SELECT DISTINCT u.email FROM @user u JOIN @persons p ON p.id=? AND p.archived_at IS NULL
    WHERE u.email_verified=1 AND coalesce(u.banned,0)=0 AND
    ((u.id=p.user_id AND instr(','||u.role||',',',student,')>0) OR
    (instr(','||u.role||',',',guardian,')>0 AND EXISTS(SELECT 1 FROM @guardian_access ga JOIN @contacts t ON t.id=ga.contact_id
    JOIN @personContact pc ON pc.contact_id=ga.contact_id AND pc.person_id=p.id
    WHERE ga.user_id=u.id AND ga.person_id=p.id AND pc.guardian=1 AND t.archived_at IS NULL)))`,
    student,
  );
  for (const row of recipients)
    await send(
      String(row.email),
      messages[event] + " Fecha del examen " + String(exam.date) + ".",
    );
}
