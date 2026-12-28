import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Medal,
  CalendarCheck,
  CheckCircle2,
} from "lucide-react";
import { api, type FamilyStudent } from "../client/client";
import { State } from "../components/ui/common";
import { Button } from "../components/ui/button";
import { Belt } from "../components/ui/belt";
import {
  NativeSelect,
  NativeSelectOption,
} from "../components/ui/native-select";
import { useView } from "../lib/navigation";
import { medals } from "../lib/shinsa";
import { belts, type RankCode } from "../ranks";
import "./progress-summary.css";

export function ProgressSummary({
  student,
  targets,
}: {
  student: FamilyStudent;
  targets: RankCode[];
}) {
  const [choice, select] = useState<RankCode>();
  const to = targets.find((t) => t === choice) ?? targets[0]!;
  return (
    <div className="progress-summary">
      <div className="ps-rank">
        <Belt name={student.rankName} />
        <ArrowRight size={16} />
        {targets.length > 1 ? (
          <NativeSelect
            size="sm"
            className="w-auto"
            aria-label="Grado al que aspira"
            value={to}
            onChange={(e) => select(targets.find((t) => t === e.target.value))}
          >
            {targets.map((t) => (
              <NativeSelectOption key={t} value={t}>
                {belts
                  .find((b) => b.code === t)
                  ?.name.split(" · ")
                  .pop()}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : (
          <Belt code={to} />
        )}
      </div>
      <Summary key={to} studentId={student.studentId} to={to} />
    </div>
  );
}

function Summary({ studentId, to }: { studentId: string; to: RankCode }) {
  const { fmt } = useView();
  const [expanded, toggle] = useState(false);
  const q = useQuery(
    api.progress.getEligibility.queryOptions({ input: { studentId, to } }),
  );
  if (!q.data) return <State query={q} />;
  const d = q.data,
    all = d.requirements,
    pending = all.filter((g) => !g.met),
    done = all.length - pending.length;
  const pct = all.length ? Math.round((done * 100) / all.length) : 0;
  const medal = all.find((g) => g.name === medals);
  const sorted = [...pending].sort(
    (a, b) =>
      Number(b.evaluated) - Number(a.evaluated) ||
      Number(b.name.startsWith("Taegeuk")) -
        Number(a.name.startsWith("Taegeuk")) ||
      a.name.localeCompare(b.name, "es", { numeric: true }),
  );
  return (
    <div className="ps-layout">
      <section>
        <div className="ps-hero">
          <div
            className="ps-ring"
            style={{ background: `conic-gradient(#1446bc ${pct}%,#e5ebf7 0)` }}
          >
            <div>
              <strong>{all.length ? pct + "%" : "—"}</strong>
              <small>completado</small>
            </div>
          </div>
          <div>
            <small>Preparación para el Shinsa</small>
            <h2>
              {done} de {all.length}
            </h2>
            {all.length ? "requisitos cumplidos" : "Sin requisitos registrados"}
          </div>
        </div>
        <div className="ps-line">
          <CalendarCheck />
          <span>
            Asistencia
            <small>
              {d.total
                ? d.attended + " de " + d.total + " clases · Mínimo 80 %"
                : "Sin clases computables"}
            </small>
          </span>
          <b>
            {d.attendancePercent === null ? "—" : d.attendancePercent + " %"}
          </b>
        </div>
        <div className="ps-line">
          <Clock3 />
          <span>
            Ciclo de entrenamiento
            <small>Desde el {fmt.date(d.cycleStart)}</small>
          </span>
          <b>
            {d.asOf >= d.readyOn
              ? "4 de 4 meses"
              : "Hasta el " + fmt.date(d.readyOn)}
          </b>
        </div>
        {medal && (
          <div className="ps-line">
            <Medal />
            <span>Medallas verificadas</span>
            <b>
              {medal.evaluated ? medal.value : "—"} de {medal.levelNeeded}
            </b>
          </div>
        )}
        {d.cyclesRemaining > 0 && (
          <div className="ps-line">
            <Clock3 />
            <span>Ciclos de examen pendientes</span>
            <b>{d.cyclesRemaining}</b>
          </div>
        )}
      </section>
      <section>
        <div className="ps-date">
          <CalendarDays />
          <div>
            <small>Próximo Shinsa</small>
            <strong>
              {d.nextExamDate
                ? fmt.date(d.nextExamDate)
                : "Sin fecha programada"}
            </strong>
          </div>
        </div>
        <h3>
          {pending.length
            ? "Por completar"
            : d.eligible
              ? "Requisitos cumplidos"
              : "Preparación pendiente"}
        </h3>
        {!pending.length && (
          <div className="ps-line">
            {d.eligible && <CheckCircle2 />}
            {d.eligible
              ? "Cumples los requisitos previos al examen."
              : "Revisa el ciclo y la asistencia antes del examen."}
          </div>
        )}
        {sorted.slice(0, expanded ? undefined : 3).map((g) => (
          <div key={g.id} className="ps-line">
            <i />
            <span>
              <span>{g.name === medals ? "Medallas oficiales" : g.name}</span>
              <small>
                {!g.evaluated ? "Sin evaluar · " : ""}Meta: {g.levelNeeded}
                {g.unit === "level"
                  ? ""
                  : g.name === medals
                    ? " medallas"
                    : " " +
                      ({
                        repetitions: "repeticiones",
                        days: "días",
                        months: "meses",
                        classes: "clases",
                        minutes: "minutos",
                      }[g.unit] ?? g.unit)}
              </small>
            </span>
            <b>
              {!g.evaluated
                ? "—"
                : g.value +
                  " / " +
                  (g.unit === "level"
                    ? Math.max(g.levelNeeded, 10)
                    : g.levelNeeded)}
            </b>
          </div>
        ))}
        {pending.length > 3 && (
          <Button
            className="w-full mt-4"
            aria-expanded={expanded}
            onClick={() => toggle(!expanded)}
          >
            {expanded
              ? "Mostrar menos"
              : "Ver los " + pending.length + " pendientes"}
            <ArrowRight />
          </Button>
        )}
      </section>
    </div>
  );
}
