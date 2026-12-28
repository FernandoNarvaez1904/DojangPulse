import { useState } from "react";
import {
  UserPlus,
  Users,
  ListChecks,
  Award,
  CalendarDays,
  GraduationCap,
  TrendingUp,
  CalendarMinus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { State, Empty, More } from "../components/ui/common";
import { useView } from "../lib/navigation";
import { label, localDate } from "../lib/format";
import { rpc } from "../client/client";
import { usePages } from "../client/pages";

const historyFilters = {
  all: "Todo",
  classes: "Clases",
  absences: "Ausencias",
  achievements: "Logros",
};
type HistoryFilter = keyof typeof historyFilters;
const historyNames: Record<string, string> = {
  earned: "Insignia obtenida",
  promoted: "Cinta otorgada",
  created: "Creado",
  joined: "Inscripción",
  left: "Retiro",
  evaluated: "Evaluación",
  passed: "Examen aprobado",
  failed: "No aprobado",
};
export default function StudentHistory({ studentId }: { studentId: string }) {
  const { fmt, school } = useView();
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const events = usePages(
    ["history", studentId, filter],
    (cursor) => rpc.me.getHistory({ studentId, filter, sort: "desc", cursor }),
    true,
    30000,
  );
  const day = (at: number) => localDate(school.timezone, at);
  return (
    <>
      <div className="activity-tabs">
        {(Object.keys(historyFilters) as HistoryFilter[]).map((key) => (
          <Button
            key={key}
            variant="ghost"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {historyFilters[key]}
          </Button>
        ))}
      </div>
      <State query={events} />
      {events.isSuccess && !events.items.length && (
        <Empty>No hay actividad en esta categoría.</Empty>
      )}
      {events.items.map((event, index) => {
        const date = day(event.occurredAt);
        const prev = events.items[index - 1];
        const Icon = {
          registration: UserPlus,
          group: Users,
          progress: ListChecks,
          badge: Award,
          class: CalendarDays,
          promotion: TrendingUp,
          exam: GraduationCap,
          request: CalendarMinus,
        }[event.kind];
        return (
          <div
            key={[
              event.kind,
              event.eventKey,
              event.occurredAt,
              event.status,
              index,
            ].join("-")}
          >
            {(!prev ||
              day(prev.occurredAt).slice(0, 7) !== date.slice(0, 7)) && (
              <h2 className="activity-month">
                {fmt.date(date, { month: "long", year: "numeric" })}
              </h2>
            )}
            <div className="activity-entry" data-status={event.status}>
              <div className="activity-icon">
                <Icon size={19} />
              </div>
              <div className="min-w-0 flex-1 wrap-anywhere">
                <strong>{event.title}</strong>
                <p>
                  {fmt.date(date)} · {fmt.time(event.occurredAt)}
                </p>
                {event.classTime !== null && (
                  <p>
                    Clase del {fmt.date(day(event.classTime))} ·{" "}
                    {fmt.time(event.classTime)}
                  </p>
                )}
                {event.reason && <p>{event.reason}</p>}
              </div>
              <strong className="activity-state">
                {historyNames[event.status] ?? label(event.status)}
              </strong>
            </div>
          </div>
        );
      })}
      <More {...events.more} />
    </>
  );
}
