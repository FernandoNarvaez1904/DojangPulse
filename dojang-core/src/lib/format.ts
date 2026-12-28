import type { School } from "../client/client";
export function localDate(zone: string, instant = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join("-");
}
export function formats(s: School, now = Date.now()) {
  const date = (
    day: string,
    opts: Intl.DateTimeFormatOptions = {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ) =>
    new Intl.DateTimeFormat(s.locale, { ...opts, timeZone: "UTC" }).format(
      new Date(day + "T12:00:00Z"),
    );
  return {
    today: localDate(s.timezone, now),
    date,
    time: (n: number) =>
      new Intl.DateTimeFormat(s.locale, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: s.timezone,
      }).format(n),
  };
}
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}
export function full(p: { firstName: string; lastName: string }) {
  return p.firstName + " " + p.lastName;
}
export const statusNames: Record<string, string> = {
  scheduled: "Programada",
  completed: "Finalizada",
  active: "En curso",
  cancelled: "Cancelada",
  present: "Presente",
  absent: "Ausente",
  excused: "Justificada",
  pending: "Pendiente",
  revoked: "Revocada",
  accepted: "Aceptada",
  expired: "Vencida",
};
export const label = (value: string) => statusNames[value] ?? value;
