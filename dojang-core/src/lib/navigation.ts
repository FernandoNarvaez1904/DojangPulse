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
  poomsae: "Poomsae",
  golpes: "Técnicas de golpe",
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
export const portals = {
  admin: "Administración",
  family: "Estudiantes y responsables",
};
export type Portal = keyof typeof portals;
export function availablePortals(grants: readonly string[]): Portal[] {
  const views: Portal[] = [];
  if (grants.includes("admin")) views.push("admin");
  if (grants.includes("student") || grants.includes("guardian"))
    views.push("family");
  return views;
}
export function accessibleStudent(s: { self: boolean; dependent: boolean }) {
  return s.self || s.dependent;
}
export const tabs: Record<Portal, Page[]> = {
  admin: ["alumnos", "clases", "escanear", "mas"],

  family: ["carne", "horario", "progreso", "mas"],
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
export const extra: Record<Portal, Page[]> = {
  admin: [...management, "poomsae", "golpes", "cuentas", "ajustes"],

  family: ["poomsae", "golpes", "historial", "asistencia", "exam", "insignias"],
};
export type UserView = {
  role: Portal;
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
