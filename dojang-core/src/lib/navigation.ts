import { createContext, useContext } from "react";
import { z } from "zod";
import type { School } from "../client/client";
import type { formats } from "./format";
export const roles = {
  admin: "Administración",

  student: "Estudiante",
  guardian: "Responsable",
};
export type Role = keyof typeof roles;
export function isRole(s: string): s is Role {
  return Object.hasOwn(roles, s);
}
export const titles = {
  hoy: "Hoy",
  alumnos: "Alumnos",
  expediente: "Expediente",
  clases: "Clases",
  ausencias: "Solicitudes de ausencia",
  historial: "Historial",
  mas: "Más",
  exam: "Exámenes",
  escanear: "Escanear",
  horario: "Horario",
  carne: "Carné",
  progreso: "Progreso",
  grupos: "Grupos",
  grados: "Requisitos de ascenso",
  insignias: "Insignias",
  informes: "Informes",
  cuentas: "Cuentas y permisos",
  ajustes: "Configuración",
  asistencia: "Asistencia",
  familia: "Responsables",
  turnos: "Horarios",
};
export type Page = keyof typeof titles;
export const searchSchema = z.object({
  page: z
    .enum(Object.keys(titles) as [Page, ...Page[]])
    .catch("hoy")
    .optional(),
  id: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,64}$/)
    .optional()
    .catch(undefined),
  returnClass: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,64}$/)
    .optional()
    .catch(undefined),
  day: z.iso.date().optional().catch(undefined),
});
export type Destination = z.output<typeof searchSchema>;
export const tabs: Record<Role, Page[]> = {
  admin: ["alumnos", "clases", "escanear", "mas"],

  student: ["carne", "horario", "progreso", "mas"],
  guardian: ["hoy", "horario", "carne", "mas"],
};
const management: Page[] = [
  "ausencias",
  "grupos",
  "turnos",
  "familia",
  "grados",
  "exam",
  "insignias",
  "informes",
];
export const extra: Record<Role, Page[]> = {
  admin: [...management, "cuentas", "ajustes"],

  student: ["historial", "asistencia", "exam", "insignias"],
  guardian: ["historial", "asistencia", "exam", "progreso", "insignias"],
};
export type UserView = {
  role: Role;
  can: (operation: string) => boolean;
  school: School;
  fmt: ReturnType<typeof formats>;
  online: boolean;
  wide: boolean;
  go: (page: Page, id?: string, day?: string, returnClass?: string) => void;
  page: Page;
  id?: string;
  day?: string;
  returnClass?: string;
};
export const ViewContext = createContext<UserView | null>(null);
export function useView() {
  const value = useContext(ViewContext);
  if (!value) throw Error("Missing portal");
  return value;
}
