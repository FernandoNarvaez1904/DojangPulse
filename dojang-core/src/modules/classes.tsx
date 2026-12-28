import { StudentName } from "./student-name";
import {
  Table,
  TableHead,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Status, useAction } from "@/components/ui/common";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { api, rpc, type Lesson } from "../client/client";
import { usePages } from "../client/pages";
import { Row, Heading, State, Empty, More } from "../components/ui/common";
import { EditForm } from "../components/ui/form";
import { useView } from "../lib/navigation";
import { label, localDate } from "../lib/format";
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
          name: "day",
          half: true,
          section: "Horario",
          label: "Día",
          type: "date",
          initial: props.day,
        },
        { name: "start", half: true, label: "Hora de inicio", type: "time" },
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
          start,
          end: start + Number(v.duration) * 60_000,
        });
        go("clases", undefined, v.day);
      }}
    ></EditForm>
  );
}
export function AbsenceRequests({ classId }: { classId?: string }) {
  const { fmt, school, can, go } = useView();
  const [reviewed, setReviewed] = useState(false);
  const action = useAction();
  const requests = usePages(
    ["absenceRequests", classId, reviewed],
    (cursor) =>
      rpc.attendance.listAbsences({
        classId,
        cursor,
        reviewed,
        sort: reviewed ? "desc" : "asc",
      }),
    can("attendance.listAbsences"),
    30000,
  );
  if (!can("attendance.listAbsences")) return null;
  if (classId && !requests.items.length && !requests.error) return null;
  return (
    <div className={classId ? "class-absences" : "absence-inbox"}>
      {classId ? (
        <h2 className="roster-title">Solicitudes de ausencia</h2>
      ) : (
        <>
          <Heading title="Solicitudes de ausencia" />
          <div className="activity-tabs">
            {["Pendientes", "Revisadas"].map((name, i) => (
              <Button
                key={name}
                variant="ghost"
                aria-pressed={reviewed === !!i}
                onClick={() => setReviewed(!!i)}
              >
                {name}
              </Button>
            ))}
          </div>
        </>
      )}
      <State query={requests} />
      {!requests.items.length && requests.isSuccess && (
        <Empty>
          {reviewed
            ? "Aún no hay solicitudes revisadas."
            : "No hay solicitudes pendientes."}
        </Empty>
      )}
      {requests.items.length > 0 && (
        <section aria-label="Solicitudes de ausencia">
          {requests.items.map((item) => (
            <div key={item.classId + item.studentId} className="absence-entry">
              <div className="min-w-0 flex-1 basis-64 wrap-anywhere">
                <strong>
                  <StudentName student={item} />
                </strong>
                {!classId && (
                  <Button
                    variant="link"
                    className="absence-link"
                    onClick={() =>
                      go(
                        "clases",
                        item.classId,
                        localDate(school.timezone, item.startTime),
                      )
                    }
                  >
                    {item.groupNames || "Clase"} ·{" "}
                    {fmt.date(localDate(school.timezone, item.startTime))} ·{" "}
                    {fmt.time(item.startTime)}
                  </Button>
                )}
                <p className="absence-reason">
                  <strong>Motivo</strong> {item.reason}
                </p>
              </div>
              {item.decision ? (
                <Status value={item.decision} />
              ) : (
                can("attendance.reviewAbsence") && (
                  <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
                    {[true, false].map((approve) => (
                      <Button
                        key={String(approve)}
                        variant={approve ? "action" : "outline"}
                        disabled={action.busy}
                        onClick={() =>
                          void action.run(
                            async () => {
                              await rpc.attendance.reviewAbsence({
                                studentId: item.studentId,
                                classId: item.classId,
                                approve,
                              });
                            },
                            approve
                              ? "Ausencia justificada"
                              : "Solicitud rechazada · Ausente",
                          )
                        }
                      >
                        {approve ? "Aceptar" : "Rechazar"}
                      </Button>
                    ))}
                  </div>
                )
              )}
            </div>
          ))}
          <More {...requests.more} />
        </section>
      )}{" "}
    </div>
  );
}
function ExpectedStudents({ classId }: { classId: string }) {
  const preview = useQuery({
    queryKey: ["expectedStudents", classId],
    queryFn: () => rpc.attendance.getRoster({ classId }),
    staleTime: 0,
    refetchInterval: 30000,
  });
  if (!preview.data || preview.error)
    return <State query={preview} shape="roster" />;
  const students = preview.data.items;
  return (
    <>
      <h2 className="roster-title">Alumnos inscritos ({students.length})</h2>
      {students.length ? (
        <>
          <p className="class-note">Inicia la clase para marcar asistencia.</p>
          <Table className="expected-students" aria-label="Alumnos inscritos">
            <TableHeader>
              <TableRow>
                <TableHead>Alumno</TableHead>
                <TableHead>Código</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.studentId}>
                  <TableCell>
                    <strong>
                      <StudentName student={student} />
                    </strong>
                  </TableCell>
                  <TableCell>
                    <code>{student.studentId}</code>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : (
        <Empty>No hay alumnos inscritos en los grupos de esta clase.</Empty>
      )}
    </>
  );
}
export default function Classes() {
  const { fmt, go, day, id, role, page, can, wide, school } = useView();
  const [add, setAdd] = useState(false);
  const scan = page === "escanear",
    date = day ?? fmt.today;
  const [span, setSpan] = useState<"day" | "week" | "month">("month");
  const days =
    scan || id ? 1 : !wide || span === "month" ? 0 : span === "week" ? 7 : 1;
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
  const allowed = can("classes.list");
  const list = usePages(
    ["classes", role, input],
    (cursor) => rpc.classes.list({ ...input, cursor }),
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
  if (current?.state === "scheduled") {
    const { slot } = lessonTimes(school);
    return (
      <>
        <Heading
          title={current.groupNames || "Clase"}
          back={() => go("clases", undefined, date)}
          subtitle={
            fmt.date(date, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }) +
            " · " +
            slot(current) +
            " · " +
            label(current.state)
          }
        >
          <Roster key={current.id} lesson={current} />
        </Heading>
        <AbsenceRequests classId={current.id} />
        {can("attendance.getRoster") && (
          <ExpectedStudents key={current.id} classId={current.id} />
        )}
      </>
    );
  }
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
        <AbsenceRequests classId={current.id} />
        <Roster key={current.id} lesson={current} scan={scan} />
      </>
    );
  return (
    <>
      <Heading title={scan ? "Selecciona una clase activa" : "Clases"}>
        {!scan && can("classes.create") && can("groups.list") && (
          <Button variant="action" onClick={() => setAdd(true)}>
            <Plus />
            Nueva clase
          </Button>
        )}
      </Heading>

      {!scan && (
        <div className="tools class-date">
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
        <Empty
          icon={CalendarDays}
          hint={
            scan
              ? "Elige una clase en curso para abrir la lista."
              : "Prueba con otra fecha en el calendario."
          }
        >
          {scan
            ? "Inicia una clase antes de escanear."
            : "Sin clases para este período."}
        </Empty>
      )}
      {list.data && !scan && days !== 1 ? (
        <Calendar lessons={lessons} from={from} to={to} selected={date} />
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
              fmt.time(l.endTime)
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

function lessonTimes(school: { locale: string; timezone: string }) {
  const clock = new Intl.DateTimeFormat(school.locale, {
    timeZone: school.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const slot = (l: Lesson) =>
    clock.format(l.startTime) + " – " + clock.format(l.endTime);
  return { clock, slot };
}
function Calendar({
  lessons,
  from,
  to,
  selected,
}: {
  selected: string;
  lessons: Lesson[];
  from: string;
  to: string;
}) {
  const { fmt, school, go, wide } = useView();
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
  const days = Array.from({ length: count }, (_, i) =>
    new Date(start + i * 86400000).toISOString().slice(0, 10),
  );
  const { clock, slot } = lessonTimes(school);
  const heading = (day: string) =>
    fmt.date(day, { weekday: "short", day: "numeric", month: "short" });
  const event = (l: Lesson, day: string) => (
    <Button
      variant="plain"
      key={l.id}
      className={"lesson " + l.state}
      onClick={() => go("clases", l.id, day)}
    >
      {count !== 7 && <time>{clock.format(l.startTime)}</time>}
      <strong>{l.groupNames || "Clase"}</strong>
      {l.state !== "scheduled" && <span>{label(l.state)}</span>}
      <span className="sr-only">
        {" "}
        {heading(day)} ·{" "}
        {count === 7 ? slot(l) : "hasta " + clock.format(l.endTime)}{" "}
        {l.state === "scheduled" && label(l.state)}
      </span>
    </Button>
  );
  if (!wide)
    return (
      <>
        <div className="compact-month">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <strong key={d}>{d}</strong>
          ))}
          {days.map((day, i) => {
            const total = byDay.get(day)?.length ?? 0;
            return (
              <Button
                key={day}
                variant="ghost"
                style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                aria-label={
                  heading(day) +
                  ", " +
                  total +
                  (total === 1 ? " clase" : " clases")
                }
                aria-pressed={day === selected}
                aria-current={day === fmt.today ? "date" : undefined}
                data-lessons={total > 0}
                onClick={() => go("clases", undefined, day)}
              >
                {i + 1}
              </Button>
            );
          })}
        </div>
        <h3>
          {fmt.date(selected, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </h3>
        {byDay.get(selected)?.map((l) => (
          <Row
            key={l.id}
            title={l.groupNames ?? "Clase"}
            detail={slot(l)}
            end={<Status value={l.state} />}
            onClick={() => go("clases", l.id, selected)}
          />
        ))}
        {!byDay.has(selected) && lessons.length > 0 && (
          <p>Sin clases para este día.</p>
        )}
      </>
    );
  if (count === 7)
    return (
      <div className="calendar">
        <Table className="week-grid" aria-label="Horario semanal">
          <TableHeader>
            <TableRow>
              <TableHead>Hora</TableHead>
              {days.map((day) => (
                <TableHead
                  key={day}
                  aria-current={day === fmt.today ? "date" : undefined}
                >
                  {heading(day)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from(new Set(lessons.map(slot)))
              .sort()
              .map((range) => (
                <TableRow key={range}>
                  <TableHead scope="row">{range}</TableHead>
                  {days.map((day) => (
                    <TableCell key={day}>
                      {byDay
                        .get(day)
                        ?.filter((l) => slot(l) === range)
                        .map((l) => event(l, day))}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
    );
  return (
    <div className="calendar month-grid">
      {days.map((day, i) => (
        <section
          key={day}
          style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
          data-today={day === fmt.today}
        >
          <h3>{heading(day)}</h3>
          {byDay.get(day)?.map((l) => event(l, day))}
        </section>
      ))}
    </div>
  );
}
