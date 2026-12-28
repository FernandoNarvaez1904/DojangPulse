import { isPoomsae } from "./poomsae";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../client/client";
import { Row, State } from "../components/ui/common";
import { useView } from "../lib/navigation";
import type { RankCode } from "../ranks";

export function Cycle({
  studentId,
  to,
  examId,
}: {
  studentId: string;
  to: RankCode;
  examId?: string;
}) {
  const { fmt } = useView();
  const q = useQuery(
    api.progress.getEligibility.queryOptions({
      input: { studentId, to, examId },
    }),
  );
  const data = q.data;
  if (!data) return <State query={q} />;
  const unmet = data.requirements.filter((r) => !r.met);
  return (
    <section className="mb-4">
      <h2 className="font-semibold">Preparación para el Shinsa</h2>
      {examId && (
        <p>
          Al {fmt.date(data.asOf)} ·{" "}
          {data.eligible ? "Requisitos cumplidos" : "Requisitos pendientes"}
        </p>
      )}
      <Row
        title="Ciclo de 4 meses"
        detail={"Inicio del ciclo: " + fmt.date(data.cycleStart)}
        end={data.asOf >= data.readyOn ? "Cumplido" : fmt.date(data.readyOn)}
      />
      <Row
        title="Asistencia · mínimo 80 %"
        detail={
          data.total
            ? data.attended +
              " de " +
              data.total +
              " clases en los últimos 4 meses"
            : "Sin clases computables"
        }
        end={
          data.attendancePercent === null ? "—" : data.attendancePercent + " %"
        }
      />
      {data.cyclesRemaining > 0 && (
        <Row title="Ciclos de examen pendientes" end={data.cyclesRemaining} />
      )}
      {examId && unmet.length > 0 && (
        <details>
          <summary className="py-2 cursor-pointer">
            Requisitos pendientes ({unmet.length})
          </summary>
          {unmet.map((r) => (
            <Row key={r.id} title={r.name} end={"Meta " + r.levelNeeded} />
          ))}
        </details>
      )}
    </section>
  );
}

function category(row: { unit: string; name: string }) {
  if (isPoomsae(row)) return "Poomsae";
  if (["Condición física", "Elasticidad y postura"].includes(row.name))
    return "Preparación física";
  const [label, detail] = row.name.split(" · ");
  return detail && label ? label : "Otros requisitos";
}
export function RequirementGroups<
  T extends { name: string; unit: string },
>(props: { items: T[]; render: (item: T) => ReactNode }) {
  const groups = new Map<string, T[]>();
  for (const item of props.items) {
    const key = category(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  return (
    <>
      {Array.from(groups, ([name, items]) => (
        <details
          className="my-2 rounded-lg border px-3"
          key={name}
          open={name === "Poomsae" || groups.size === 1}
        >
          <summary className="cursor-pointer py-3 font-semibold text-sm">
            {name} ({items.length})
          </summary>
          {items.map(props.render)}
        </details>
      ))}
    </>
  );
}
