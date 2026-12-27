import { z } from "zod";
export const rankCode = z.enum([
  "GUP_10",
  "GUP_9",
  "GUP_8",
  "GUP_7",
  "GUP_6",
  "GUP_5",
  "GUP_4",
  "GUP_3",
  "GUP_2",
  "GUP_1",
  "POOM_1",
  "POOM_2",
  "POOM_3",
  "POOM_4",
  "DAN_1",
  "DAN_2",
  "DAN_3",
  "DAN_4",
  "DAN_5",
  "DAN_6",
  "DAN_7",
  "DAN_8",
  "DAN_9",
]);
export type RankCode = z.infer<typeof rankCode>;
type Belt = {
  code: RankCode;
  name: string;
  color: string;
  stripe: string | null;
  next: RankCode[];
};
export const belts: readonly Belt[] = [
  {
    code: "GUP_10",
    name: "Blanco · 10.º Gup",
    color: "#ffffff",
    stripe: null,
    next: ["GUP_9"],
  },
  {
    code: "GUP_9",
    name: "Blanco Avanzado · 9.º Gup",
    color: "#ffffff",
    stripe: "#f5c523",
    next: ["GUP_8"],
  },
  {
    code: "GUP_8",
    name: "Amarillo · 8.º Gup",
    color: "#f5c523",
    stripe: null,
    next: ["GUP_7"],
  },
  {
    code: "GUP_7",
    name: "Amarillo Avanzado · 7.º Gup",
    color: "#f5c523",
    stripe: "#167342",
    next: ["GUP_6"],
  },
  {
    code: "GUP_6",
    name: "Verde · 6.º Gup",
    color: "#167342",
    stripe: null,
    next: ["GUP_5"],
  },
  {
    code: "GUP_5",
    name: "Verde Avanzado · 5.º Gup",
    color: "#167342",
    stripe: "#144eaa",
    next: ["GUP_4"],
  },
  {
    code: "GUP_4",
    name: "Azul · 4.º Gup",
    color: "#144eaa",
    stripe: null,
    next: ["GUP_3"],
  },
  {
    code: "GUP_3",
    name: "Azul Avanzado · 3.º Gup",
    color: "#144eaa",
    stripe: "#d62119",
    next: ["GUP_2"],
  },
  {
    code: "GUP_2",
    name: "Rojo · 2.º Gup",
    color: "#d62119",
    stripe: null,
    next: ["GUP_1"],
  },
  {
    code: "GUP_1",
    name: "Rojo Avanzado · 1.º Gup",
    color: "#d62119",
    stripe: "#111111",
    next: ["DAN_1", "POOM_1"],
  },
  {
    code: "POOM_1",
    name: "Rojo y negro · 1.º Poom",
    color: "#d62119",
    stripe: "#111111",
    next: ["POOM_2", "DAN_1"],
  },
  {
    code: "POOM_2",
    name: "Rojo y negro · 2.º Poom",
    color: "#d62119",
    stripe: "#111111",
    next: ["POOM_3", "DAN_2"],
  },
  {
    code: "POOM_3",
    name: "Rojo y negro · 3.º Poom",
    color: "#d62119",
    stripe: "#111111",
    next: ["POOM_4", "DAN_3"],
  },
  {
    code: "POOM_4",
    name: "Rojo y negro · 4.º Poom",
    color: "#d62119",
    stripe: "#111111",
    next: ["DAN_4"],
  },
  {
    code: "DAN_1",
    name: "Negro · 1.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_2"],
  },
  {
    code: "DAN_2",
    name: "Negro · 2.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_3"],
  },
  {
    code: "DAN_3",
    name: "Negro · 3.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_4"],
  },
  {
    code: "DAN_4",
    name: "Negro · 4.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_5"],
  },
  {
    code: "DAN_5",
    name: "Negro · 5.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_6"],
  },
  {
    code: "DAN_6",
    name: "Negro · 6.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_7"],
  },
  {
    code: "DAN_7",
    name: "Negro · 7.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_8"],
  },
  {
    code: "DAN_8",
    name: "Negro · 8.º Dan",
    color: "#111111",
    stripe: null,
    next: ["DAN_9"],
  },
  {
    code: "DAN_9",
    name: "Negro · 9.º Dan",
    color: "#111111",
    stripe: null,
    next: [],
  },
];
export function beltByName(name: string | null) {
  return belts.find((b) => b.name === name);
}
export const rankPaths = belts.flatMap((b) =>
  b.next.map((to) => ({
    id: b.code,
    nextRankId: to,
    key: b.code + ":" + to,
    name: b.name + " → " + belts.find((t) => t.code === to)!.name,
  })),
);
export function beltColor(belt: Belt) {
  return !belt.stripe
    ? belt.color
    : belt.code.startsWith("POOM")
      ? `linear-gradient(${belt.color} 50%,${belt.stripe} 50%)`
      : `linear-gradient(90deg,${belt.color} 72%,${belt.stripe} 72% 83%,${belt.color} 83%)`;
}
