import { BookOpen, ChevronDown } from "lucide-react";

export const levels = [
  ["Sin iniciar", "Aún no ha empezado a practicar la forma."],
  ["Introducción", "Reconoce los primeros movimientos."],
  ["Principiante", "Realiza algunos movimientos con ayuda."],
  ["En aprendizaje", "Recuerda varias secuencias."],
  ["En desarrollo", "Realiza la mitad de la forma sin ayuda."],
  ["Básico", "Completa la forma con ayuda."],
  ["Intermedio", "Completa la forma sin ayuda, con varios errores."],
  ["Competente", "Recuerda la secuencia y necesita ajustes técnicos."],
  ["Aprobado", "Ejecuta toda la secuencia con errores menores."],
  ["Avanzado", "Demuestra muy buena técnica, ritmo y equilibrio."],
  ["Dominado", "Demuestra precisión, potencia y control excepcionales."],
] as const;

export function isPoomsae(r: { name: string; unit: string }) {
  return (
    r.unit === "level" &&
    /^(Taegeuk [1-8] · .+ Jang|Koryo|Keumgang|Taebaek|Pyongwon|Jitae|Cheonkwon|Hansu|Ilyeo)$/i.test(
      r.name,
    )
  );
}

export function PoomsaeGuide() {
  return (
    <details className="group my-4 rounded-xl border bg-background">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 text-sm font-semibold">
        <BookOpen className="text-primary" size={20} />
        Niveles de poomsae
        <ChevronDown className="ml-auto group-open:rotate-180" size={18} />
      </summary>
      <div className="border-t">
        <PoomsaeLevels />
      </div>
    </details>
  );
}

export function PoomsaeLevels() {
  return (
    <ol start={0} className="divide-y">
      {levels.map(([name, description], index) => (
        <li key={name} className="flex items-center gap-3 px-4 py-2 text-sm">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary font-bold text-primary">
            {index}
          </span>
          <span className="grid flex-1 gap-0.5 md:grid-cols-[10rem_1fr] md:items-center">
            <strong className="font-semibold">{name}</strong>
            <span className="text-muted-foreground">{description}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
