import { Temporal } from "@js-temporal/polyfill";
import { type Context, fail, settings, one } from "../core";

export async function familyMedical(c: Context, code: string) {
  const self = "(? AND p.user_id=?)";
  const dependent = `(? AND EXISTS(
    SELECT 1 FROM @guardian_access a
    JOIN @contacts t ON t.id=a.contact_id
    JOIN @personContact pc ON pc.contact_id=a.contact_id AND pc.person_id=a.person_id
    WHERE a.person_id=p.id AND a.user_id=? AND pc.guardian=1 AND t.archived_at IS NULL
  ))`;
  const studentArgs = [Number(c.roles.includes("student")), c.userId];
  const guardianArgs = [Number(c.roles.includes("guardian")), c.userId];
  const from =
    "FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE r.student_id=? AND p.archived_at IS NULL";
  const { id, birthDate, isSelf, isDependent } = await one(
    c,
    `SELECT p.id,p.birthDate,${self} isSelf,${dependent} isDependent ${from}`,
    ...studentArgs,
    ...guardianArgs,
    code,
  );
  if (isDependent)
    return {
      where: `person_id=(SELECT p.id ${from} AND ${dependent} AND p.id=?)`,
      args: [code, ...guardianArgs, Number(id)],
    };
  if (!isSelf) fail("FORBIDDEN");
  const { timezone, adultAge } = await settings(c);
  const birthday = Temporal.PlainDate.from(String(birthDate)).add({
    years: adultAge,
  });
  const adult =
    Temporal.PlainDate.compare(Temporal.Now.plainDateISO(timezone), birthday) >=
    0;
  if (!adult) fail("FORBIDDEN");
  // Recheck the applicable relationship and age inputs in the actual read or write.
  return {
    where: `person_id=(SELECT p.id ${from} AND ${self} AND p.id=? AND p.birthDate=? AND EXISTS(SELECT 1 FROM @school_settings WHERE json_extract(config,'$.adultAge')=? AND json_extract(config,'$.timezone')=?))`,
    args: [
      code,
      ...studentArgs,
      Number(id),
      String(birthDate),
      adultAge,
      timezone,
    ],
  };
}
