import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Status } from "@/components/ui/common";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { api, rpc, type Lesson } from "../client/client";
import { usePages } from "../client/pages";
import { Row, Heading, State, Empty, More } from "../components/ui/common";
import { EditForm } from "../components/ui/form";
import { useView } from "../lib/navigation";
import { full, label, localDate } from "../lib/format";
import { Roster } from "./attendance";

export function Banner(props: {
  title: string;
  time?: string;
  state?: string;
}) {
  return (
    <div className="hero">
      <img
        src="/photography/training-800.webp"
        srcSet="/photography/training-800.webp 800w, /photography/training-1600.webp 1600w"
        sizes="(min-width:1024px) 54vw,100vw"
        alt=""
        fetchPriority="high"
      />
      <div>
        {props.state && (
          <span className="live" data-state={props.state}>
            {label(props.state)}
          </span>
        )}
        <h2>{props.title}</h2>
        {props.time && <span>{props.time}</span>}
      </div>
    </div>
  );
}
export function Agenda(props: { items: Lesson[]; readOnly?: boolean }) {
  const { go, school, fmt } = useView();
  return props.items.length ? (
    props.items.map((l) => (
      <Row
        key={l.id}
        title={
          <span className="agenda-title">
            <time>{fmt.time(l.startTime)}</time>
            {l.groupNames || "Clase"}
          </span>
        }
        detail={
          props.readOnly ||
          localDate(school.timezone, l.startTime) !== fmt.today
            ? fmt.date(localDate(school.timezone, l.startTime))
            : undefined
        }
        onClick={
          props.readOnly
            ? undefined
            : () => go("clases", l.id, localDate(school.timezone, l.startTime))
        }
      />
    ))
  ) : (
    <Empty>Sin más clases programadas.</Empty>
  );
}
export function QuickClass(props: { close: () => void; day: string }) {
  const { school, go } = useView();
  const coaches = useQuery(
    api.instructors.list.queryOptions({
      input: { limit: 100, sortBy: "name" },
    }),
  );
  const groups = useQuery(
    api.groups.list.queryOptions({ input: { limit: 100, sortBy: "name" } }),
  );
  return (
    <EditForm
      title="Nueva clase"
      close={props.close}
      fields={[
        {
          name: "group",
          label: "Grupo",
          source: groups,
          options: groups.data?.items.map((r) => [r.id, r.name]) ?? [],
        },
        {
          name: "coach",
          label: "Instructor",
          source: coaches,
          options: coaches.data?.items.map((r) => [r.studentId, full(r)]) ?? [],
        },
        { name: "day", label: "Día", type: "date", initial: props.day },
        { name: "start", label: "Hora de inicio", type: "time" },
        {
          name: "duration",
          label: "Duración en minutos",
          type: "number",
          min: 1,
          max: 1440,
          initial: "60",
        },
      ]}
      submit={async (v) => {
        const { Temporal } = await import("@js-temporal/polyfill");
        const start = Temporal.PlainDateTime.from(
          v.day + "T" + v.start,
        ).toZonedDateTime(school.timezone).epochMilliseconds;
        await rpc.classes.create({
          groups: [v.group!],
          coachId: v.coach!,
          start,
          end: start + Number(v.duration) * 60_000,
        });
        go("clases", undefined, v.day);
      }}
    ></EditForm>
  );
}
export default function Classes() {
  const { fmt, go, day, id, role, page, can, wide, school } = useView();
  const [add, setAdd] = useState(false);
  const scan = page === "escanear",
    date = day ?? fmt.today;
  const [span, setSpan] = useState<"day" | "week" | "month">("day");
  const days =
    scan || id || !wide || span === "day" ? 1 : span === "week" ? 7 : 0;
  const anchor = new Date(date + "T12:00:00Z");
  const shift = (n: number) =>
    new Date(anchor.getTime() + n * 86400000).toISOString().slice(0, 10);
  const monthDay = (delta: number, n = 1) =>
    new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + delta, n))
      .toISOString()
      .slice(0, 10);
  const from = days ? date : monthDay(0),
    to = days ? shift(days - 1) : monthDay(1, 0);
  const input = scan
    ? { state: "active" as const, limit: 100 }
    : { startDate: from, endDate: to, limit: 100 };
  const coach = role === "coach";
  const allowed = can(coach ? "me.getClasses" : "classes.list");
  const list = usePages(
    ["classes", role, input],
    (cursor) =>
      (coach ? rpc.me.getClasses : rpc.classes.list)({ ...input, cursor }),
    allowed,
    30000,
  );
  const lessons = list.items;
  if (!allowed) return <Empty>No tienes acceso al horario de clases.</Empty>;
  const current = id
    ? lessons.find((l) => l.id === id)
    : scan && lessons.length === 1
      ? lessons[0]
      : undefined;
  if (id && !list.data)
    return (
      <>
        <Heading title="Clase" back={() => go("clases", undefined, date)} />
        <State query={list} shape="roster" />
      </>
    );
  if (current)
    return (
      <>
        <Heading
          title={current.groupNames ?? "Clase"}
          back={() => go("clases", undefined, date)}
          subtitle={
            fmt.date(localDate(school.timezone, current.startTime)) +
            " · " +
            fmt.time(current.startTime) +
            " – " +
            fmt.time(current.endTime) +
            " · " +
            label(current.state)
          }
        />
        <Roster key={current.id} lesson={current} scan={scan} />
      </>
    );
  return (
    <>
      <Heading title={scan ? "Selecciona una clase activa" : "Clases"}>
        {!scan &&
          can("classes.create") &&
          can("groups.list") &&
          can("instructors.list") && (
            <Button variant="action" onClick={() => setAdd(true)}>
              <Plus />
              Nueva clase
            </Button>
          )}
      </Heading>
      {!scan && (
        <div className="tools">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Anterior"
            onClick={() =>
              go("clases", undefined, days ? shift(-days) : monthDay(-1))
            }
          >
            <ChevronLeft />
          </Button>
          <Input
            type="date"
            aria-label="Fecha"
            value={date}
            onChange={(e) =>
              go("clases", undefined, e.target.value || fmt.today)
            }
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Siguiente"
            onClick={() =>
              go("clases", undefined, days ? shift(days) : monthDay(1))
            }
          >
            <ChevronRight />
          </Button>
          <Button variant="outline" onClick={() => go("clases")}>
            Hoy
          </Button>
          {wide && (
            <NativeSelect
              aria-label="Período"
              value={span}
              onChange={(e) => setSpan(e.target.value as typeof span)}
            >
              <NativeSelectOption value="day">Día</NativeSelectOption>
              <NativeSelectOption value="week">Semana</NativeSelectOption>
              <NativeSelectOption value="month">Mes</NativeSelectOption>
            </NativeSelect>
          )}
        </div>
      )}
      <State query={list} shape="agenda" />
      {list.data && !lessons.length && (
        <Empty>
          {scan
            ? "Inicia una clase antes de escanear."
            : "Sin clases para este período."}
        </Empty>
      )}
      {list.data && wide && !scan && days !== 1 ? (
        <Calendar lessons={lessons} from={from} to={to} />
      ) : (
        lessons.map((l) => (
          <Row
            key={l.id}
            title={l.groupNames ?? "Clase"}
            detail={
              fmt.date(localDate(school.timezone, l.startTime)) +
              " · " +
              fmt.time(l.startTime) +
              " – " +
              fmt.time(l.endTime) +
              (l.coachName ? " · " + l.coachName : "")
            }
            end={<Status value={l.state} />}
            onClick={() =>
              go(page, l.id, localDate(school.timezone, l.startTime))
            }
          />
        ))
      )}
      <More {...list.more} />
      {add && <QuickClass day={date} close={() => setAdd(false)} />}
    </>
  );
}

function Calendar({
  lessons,
  from,
  to,
}: {
  lessons: Lesson[];
  from: string;
  to: string;
}) {
  const { fmt, school, go } = useView();
  const start = Date.parse(from + "T12:00:00Z");
  const count =
    Math.round((Date.parse(to + "T12:00:00Z") - start) / 86400000) + 1;
  const offset = count === 7 ? 0 : (new Date(start).getUTCDay() + 6) % 7;
  const byDay = new Map<string, Lesson[]>();
  for (const l of lessons) {
    const day = localDate(school.timezone, l.startTime);
    const items = byDay.get(day) ?? [];
    items.push(l);
    byDay.set(day, items);
  }
  return (
    <div className="calendar">
      {Array.from({ length: count }, (_, i) => {
        const day = new Date(start + i * 86400000).toISOString().slice(0, 10);
        return (
          <section
            key={day}
            style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
            data-today={day === fmt.today}
          >
            <h3>
              {fmt.date(day, {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
            </h3>
            {byDay.get(day)?.map((l) => (
              <Button
                variant="plain"
                key={l.id}
                className={"lesson " + l.state}
                onClick={() => go("clases", l.id, day)}
              >
                <time>{fmt.time(l.startTime)}</time>
                <strong>{l.groupNames || "Clase"}</strong>
                {l.coachName && <span>{l.coachName}</span>}
                <span>{label(l.state)}</span>
              </Button>
            ))}
          </section>
        );
      })}
    </div>
  );
}
