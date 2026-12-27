import { type Context, z, rows, settings } from "../../../core";
import { Temporal } from "@js-temporal/polyfill";
export const meGetStudentsInput = z.strictObject({});
export async function meGetStudents(
  c: Context,
  _input: z.output<typeof meGetStudentsInput>,
) {
  const profiles = await rows(
    c,
    `WITH links AS (
   SELECT r.student_id,p.firstName,p.lastName,p.birthDate,k.name rankName,
    (? AND p.user_id=?) AS self,
    (? AND EXISTS(SELECT 1 FROM @guardian_access a JOIN @contacts t ON a.contact_id=t.id JOIN @personContact pc ON pc.contact_id=a.contact_id AND pc.person_id=a.person_id WHERE a.person_id=p.id AND a.user_id=? AND guardian=1 AND t.archived_at IS NULL)) AS dependent
   FROM @persons p JOIN @registration r ON r.person_id=p.id JOIN @ranks k ON k.id=p.currentRank WHERE p.archived_at IS NULL AND p.isCoach=0
  ) SELECT * FROM links WHERE self OR dependent`,
    Number(c.roles.includes("student")),
    c.userId,
    Number(c.roles.includes("guardian")),
    c.userId,
  );
  if (!profiles.length) return [];
  const { timezone, adultAge } = await settings(c);
  const today = Temporal.Now.plainDateISO(timezone);
  return profiles.map(({ birthDate, self, dependent, ...data }) => ({
    ...data,
    self: !!self,
    dependent: !!dependent,
    adult:
      Temporal.PlainDate.compare(
        today,
        Temporal.PlainDate.from(String(birthDate)).add({ years: adultAge }),
      ) >= 0,
  }));
}
