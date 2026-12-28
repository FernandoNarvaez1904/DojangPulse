import { Temporal } from "@js-temporal/polyfill";
import { type Context, fail, settings, one } from "../core";

export async function ownMedical(c: Context, code: string) {
  if (!c.roles.includes("student")) fail("FORBIDDEN");
  const { timezone, adultAge } = await settings(c);
  const from =
    "FROM @persons p JOIN @registration r ON r.person_id=p.id WHERE p.user_id=? AND r.student_id=? AND p.archived_at IS NULL";
  const { id, birthDate } = await one(
    c,
    "SELECT p.id,p.birthDate " + from,
    c.userId,
    code,
  );
  const birthday = Temporal.PlainDate.from(String(birthDate)).add({
    years: adultAge,
  });
  if (
    Temporal.PlainDate.compare(Temporal.Now.plainDateISO(timezone), birthday) <
    0
  )
    fail("FORBIDDEN");
  return {
    where: `person_id=(SELECT p.id ${from} AND p.id=? AND p.birthDate=? AND EXISTS(SELECT 1 FROM @school_settings WHERE json_extract(config,'$.adultAge')=? AND json_extract(config,'$.timezone')=?))`,
    args: [c.userId, code, Number(id), String(birthDate), adultAge, timezone],
  };
}
