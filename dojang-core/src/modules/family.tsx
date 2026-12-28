import { bloodType } from "../lib/blood-type";
import { EditForm } from "../components/ui/form";
import { Modal } from "../components/ui/common";
import { useState } from "react";
import { StudentName } from "./student-name";
import { Delayed, PageLoading } from "../components/ui/loading";
import { Belt } from "../components/ui/belt";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "../components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  CalendarDays,
  GraduationCap,
  TrendingUp,
  CalendarMinus,
  Clock,
  CircleCheck,
  CircleX,
  Download,
  IdCard,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, rpc, type FamilyStudent } from "../client/client";
import { State, Empty, Row, Heading, More } from "../components/ui/common";
import { useView, type Page, titles } from "../lib/navigation";
import { full, label, localDate, scheduleMonth } from "../lib/format";
import { usePages } from "../client/pages";
import { Banner } from "./classes";
import StudentCard from "./student-card";

const familyEmpty: Record<string, string> = {
  asistencia: "Tus asistencias aparecerán aquí.",
  progreso: "Aquí podrás consultar tus avances en el entrenamiento.",
  exam: "Aquí aparecerán tus evaluaciones.",
  insignias: "Aquí aparecerán las insignias que obtengas.",
};
const historyFilters = {
  all: "Todo",
  classes: "Clases",
  absences: "Ausencias",
  achievements: "Logros",
};
type HistoryFilter = keyof typeof historyFilters;
const historyNames: Record<string, string> = {
  earned: "Insignia obtenida",
  promoted: "Ascenso",
  passed: "Examen aprobado",
  failed: "No aprobado",
};
function StudentHistory({ studentId }: { studentId: string }) {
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
          badge: Award,
          class: CalendarDays,
          promotion: TrendingUp,
          exam: GraduationCap,
          request: CalendarMinus,
        }[event.kind];
        return (
          <div key={event.kind + event.eventKey}>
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
function FamilyRecords(props: { studentId: string }) {
  const { page, fmt, school } = useView(),
    { studentId } = props;
  const history = usePages(
    ["att", studentId],
    (cursor) => rpc.me.getAttendance({ studentId, cursor, sort: "desc" }),
    page === "asistencia",
  );
  const progress = usePages(
    ["progress", studentId],
    (cursor) => rpc.me.getProgress({ studentId, cursor }),
    page === "progreso",
  );
  const exams = usePages(
    ["exam", studentId],
    (cursor) => rpc.me.getExaminations({ studentId, cursor, sort: "desc" }),
    page === "exam",
  );
  const badges = usePages(
    ["badges", studentId],
    (cursor) => rpc.milestones.listBadges({ studentId, cursor, sort: "desc" }),
    page === "insignias",
  );
  const query =
    page === "progreso"
      ? progress
      : page === "exam"
        ? exams
        : page === "asistencia"
          ? history
          : badges;
  return (
    <>
      <State query={query} />
      {page === "progreso" &&
        progress.items.map((r) => (
          <Row
            key={r.requirementId}
            title={r.name}
            detail={r.unit}
            end={r.level + " / " + r.levelNeeded}
          />
        ))}
      {page === "asistencia" &&
        history.items.map((r) => (
          <Row
            key={r.classId}
            title={fmt.date(localDate(school.timezone, r.startTime))}
            detail={fmt.time(r.startTime)}
            end={label(r.status)}
          />
        ))}
      {page === "exam" &&
        exams.items.map((r) => (
          <Row
            key={r.id}
            title={r.name}
            detail={
              fmt.date(r.date) +
              " · " +
              (r.corrected
                ? "Corregido"
                : r.success === null
                  ? label(r.state)
                  : r.success
                    ? "Aprobado"
                    : "No aprobado") +
              (r.finalScore !== null ? " · " + r.finalScore : "")
            }
            end={
              r.success &&
              !r.corrected && (
                <ButtonLink
                  variant="link"
                  href={"/files/certificate/" + studentId + "/" + r.id}
                >
                  <Download />
                  Certificado
                </ButtonLink>
              )
            }
          />
        ))}
      {page === "insignias" &&
        badges.items.map((r) => (
          <Row
            key={r.id}
            title={r.name}
            detail={fmt.date(r.periodEnd)}
            end={String(r.value)}
          />
        ))}
      {query.data && !query.items.length && (
        <Empty hint={familyEmpty[page]}>Aún no hay registros.</Empty>
      )}
      <More {...query.more} />
    </>
  );
}
function FamilyMedical({
  studentId,
  close,
}: {
  studentId: string;
  close: () => void;
}) {
  const q = useQuery({
    queryKey: ["family-medical", studentId],
    queryFn: () => rpc.me.getMedical({ studentId }),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const previous = q.data;
  const title = "Ficha médica y emergencias";
  if (!previous)
    return (
      <Modal title={title} close={close}>
        <State query={q} shape="fields" />
      </Modal>
    );
  const labels = {
    emergencyName: "Contacto de emergencia",
    emergencyRelationship: "Parentesco",
    emergencyPhone: "Teléfono",
    allergies: "Alergias",
    conditions: "Condiciones",
    instructions: "Indicaciones",
  } as const;
  return (
    <EditForm
      title={title}
      close={close}
      fields={[
        ...Object.entries(labels).map(([name, label]) => ({
          name,
          label,
          initial: previous[name as keyof typeof labels] ?? "",
          optional: true,
        })),
        {
          name: "bloodType",
          label: "Tipo de sangre",
          options: bloodType.options.map((type) => [type, type]),
          initial: previous.bloodType ?? "",
          optional: true,
        },
      ]}
      submit={(v) =>
        rpc.me.updateMedical({
          studentId,
          previous,
          bloodType: v.bloodType ? bloodType.parse(v.bloodType) : null,
          emergencyName: v.emergencyName?.trim() || null,
          emergencyRelationship: v.emergencyRelationship?.trim() || null,
          emergencyPhone: v.emergencyPhone?.trim() || null,
          allergies: v.allergies?.trim() || null,
          conditions: v.conditions?.trim() || null,
          instructions: v.instructions?.trim() || null,
        })
      }
    >
      <p>
        Cualquier persona con el enlace o el QR del carné público puede ver
        estos datos, excepto el tipo de sangre.
      </p>
    </EditForm>
  );
}
function Linked(props: { student: FamilyStudent }) {
  const { page, fmt, go, school, can, role } = useView(),
    { student } = props,
    { studentId } = student;
  const [editing, setEditing] = useState(false);

  const home = page === "hoy";
  const classes = usePages(
    ["schedule", studentId, fmt.today],
    (cursor) => rpc.me.getSchedule({ studentId, startDate: fmt.today, cursor }),
    can("me.getSchedule") && home,
  );
  const current = classes.items.find((l) => l.endTime > Date.now());

  if (page === "carne")
    return (
      <div className="stack">
        <StudentCard studentId={studentId} />
        {((role === "student" && student.self && student.adult) ||
          (role === "guardian" && student.dependent)) &&
          can("me.getMedical") &&
          can("me.updateMedical") && (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Ficha médica y emergencias
              </Button>
              {editing && (
                <FamilyMedical
                  studentId={studentId}
                  close={() => setEditing(false)}
                />
              )}
            </>
          )}
      </div>
    );
  if (page === "historial") return <StudentHistory studentId={studentId} />;
  if (page === "horario") return <MonthlySchedule studentId={studentId} />;
  if (!home) return <FamilyRecords studentId={studentId} />;
  const links: [Page, string][] = [
    ["progreso", "me.getProgress"],
    ["asistencia", "me.getAttendance"],
    ["exam", "me.getExaminations"],
    ["insignias", "milestones.listBadges"],
  ];
  return (
    <div className="split family">
      <div className="stack">
        {can("me.getSchedule") && classes.isPending ? (
          <Delayed reserve={<div className="hero invisible" aria-hidden />}>
            <Skeleton
              role="status"
              aria-label="Cargando horario"
              className="hero bg-border!"
            />
          </Delayed>
        ) : (
          <Banner
            title={
              current?.groupNames ??
              (current ? "Próxima clase" : "Sin clases pendientes")
            }
            time={
              current
                ? fmt.date(localDate(school.timezone, current.startTime)) +
                  " · " +
                  fmt.time(current.startTime) +
                  " – " +
                  fmt.time(current.endTime)
                : "Consulta tu horario de entrenamiento"
            }
            state={current?.state}
          />
        )}
        {can("me.getSchedule") && classes.error && (
          <State query={classes} shape="agenda" />
        )}
        {can("identification.getStudentCard") && (
          <Button variant="outline" onClick={() => go("carne")}>
            <IdCard />
            Ver carné
          </Button>
        )}
      </div>
      <section>
        <h2>
          <StudentName student={student} />
        </h2>
        <p className="muted">
          <Belt name={student.rankName} /> · {studentId}
        </p>
        {links
          .filter(([, op]) => can(op))
          .map(([p]) => (
            <Row key={p} title={titles[p]} onClick={() => go(p)} />
          ))}
      </section>
    </div>
  );
}
export default function Family({
  id,
  select,
}: {
  id: string;
  select: (id: string) => void;
}) {
  const { role, page, can } = useView();

  const q = useQuery({
    ...api.me.getStudents.queryOptions({ input: {} }),
    enabled: can("me.getStudents"),
    staleTime: 15000,
  });
  const students =
    q.data?.items.filter((r) => (role === "student" ? r.self : r.dependent)) ??
    [];
  const student = students.find((s) => s.studentId === id) ?? students[0];
  if (q.isPending && can("me.getStudents"))
    return (
      <div
        className={
          page === "horario"
            ? "family-schedule"
            : page === "carne"
              ? "family-pass"
              : page === "hoy"
                ? ""
                : "reading"
        }
      >
        {page !== "hoy" && <Heading title={titles[page]} />}
        <PageLoading page={page} />
      </div>
    );
  if (q.error && !q.data) return <State query={q} />;
  if (!student)
    return (
      <Empty>
        No hay estudiantes vinculados. Consulta con la administración.
      </Empty>
    );
  return (
    <div
      className={
        page === "horario"
          ? "family-schedule"
          : page === "carne"
            ? "family-pass"
            : page === "hoy"
              ? ""
              : "reading"
      }
    >
      {page !== "hoy" && (
        <Heading
          title={titles[page]}
          subtitle={
            page === "carne" ? undefined : <StudentName student={student} />
          }
        />
      )}
      {students.length > 1 && (
        <Label className="mb-5">
          Estudiante
          <NativeSelect
            value={student.studentId}
            onChange={(e) => select(e.target.value)}
          >
            {students.map((s) => (
              <NativeSelectOption key={s.studentId} value={s.studentId}>
                {full(s)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Label>
      )}
      <Linked key={student.studentId} student={student} />
    </div>
  );
}

const absenceIcons = { pending: Clock, excused: CircleCheck, absent: CircleX };
function AbsenceStatus({ status }: { status: keyof typeof absenceIcons }) {
  const Icon = absenceIcons[status];
  return (
    <small className="absence-status" data-status={status}>
      <Icon size={15} strokeWidth={2.5} aria-hidden />
      <strong>{label(status)}</strong>
    </small>
  );
}
function MonthlySchedule({ studentId }: { studentId: string }) {
  const { fmt, school, can } = useView();
  const [offset, setOffset] = useState(0);
  const [selected, select] = useState<string>();
  const month = scheduleMonth(fmt.today, offset);
  const classes = usePages(
    ["schedule", studentId, month],
    (cursor) => rpc.me.getSchedule({ studentId, ...month, cursor }),
    can("me.getSchedule"),
    30000,
  );
  const first = new Date(month.startDate).getUTCDay();
  const count = Number(month.endDate.slice(-2));
  const title = fmt.date(month.startDate, { month: "long", year: "numeric" });
  const clock = new Intl.DateTimeFormat("es-NI", {
    timeZone: school.timezone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  });
  const lessons = classes.items.map((item) => ({
    ...item,
    day: localDate(school.timezone, item.startTime),
  }));
  const choice = lessons.find((item) => item.id === selected);
  const canRequest = (item: (typeof lessons)[number]) =>
    can("attendance.requestAbsence") &&
    item.state === "scheduled" &&
    item.startTime > Date.now() &&
    !item.absenceStatus;
  return (
    <>
      <div className="month-tools">
        <h2 aria-live="polite">{title}</h2>
        <Button variant="outline" onClick={() => setOffset(0)}>
          Hoy
        </Button>
        <Button
          variant="ghost"
          aria-label="Mes anterior"
          onClick={() => setOffset(offset - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          aria-label="Mes siguiente"
          onClick={() => setOffset(offset + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
      <State query={classes} shape="agenda" />
      {classes.data && (
        <>
          {lessons.some(canRequest) && (
            <p className="class-note">
              Selecciona una clase futura para justificar una ausencia.
            </p>
          )}
          {choice && (
            <EditForm
              title="Justificar ausencia"
              button="Enviar solicitud"
              success="Solicitud enviada"
              close={() => select(undefined)}
              fields={[
                {
                  name: "reason",
                  label: "Motivo de la ausencia",
                  type: "textarea",
                },
              ]}
              submit={(v) =>
                rpc.attendance.requestAbsence({
                  studentId,
                  classId: choice.id,
                  reason: v.reason!,
                })
              }
            >
              <p>
                {choice.groupNames} · {fmt.date(choice.day)} ·{" "}
                {fmt.time(choice.startTime)}
              </p>
              <p>
                Administración revisará tu solicitud. Si la rechaza, se
                registrará una ausencia.
              </p>
            </EditForm>
          )}
          <div className="family-month">
            {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map((day) => (
              <strong key={day}>{day}</strong>
            ))}
            {Array.from(
              { length: Math.ceil((first + count) / 7) * 7 },
              (_, index) => {
                const n = index - first + 1;
                if (n < 1 || n > count) return <div key={index} aria-hidden />;
                const day =
                  month.startDate.slice(0, 8) + String(n).padStart(2, "0");
                return (
                  <div key={index}>
                    <time
                      dateTime={day}
                      aria-current={day === fmt.today ? "date" : undefined}
                    >
                      {n}
                    </time>
                    {lessons
                      .filter((item) => item.day === day)
                      .map((item) =>
                        canRequest(item) ? (
                          <Button
                            variant="plain"
                            size="plain"
                            type="button"
                            className="family-lesson"
                            key={item.id}
                            aria-label={
                              "Justificar ausencia · " +
                              item.groupNames +
                              " · " +
                              fmt.date(day) +
                              " · " +
                              fmt.time(item.startTime)
                            }
                            onClick={() => select(item.id)}
                          >
                            <b>{clock.format(item.startTime)}</b>
                            <span>{item.groupNames || "Clase"}</span>
                          </Button>
                        ) : (
                          <div className="family-lesson" key={item.id}>
                            <b>{clock.format(item.startTime)}</b>
                            <span>{item.groupNames || "Clase"}</span>
                            {item.absenceStatus && (
                              <AbsenceStatus status={item.absenceStatus} />
                            )}
                          </div>
                        ),
                      )}
                  </div>
                );
              },
            )}
          </div>
          {lessons.some((item) => item.absenceStatus) && (
            <div className="absence-legend" aria-label="Estados de ausencia">
              {(["pending", "excused", "absent"] as const).map((status) => (
                <AbsenceStatus key={status} status={status} />
              ))}
            </div>
          )}
          <div className="month-key">
            {[
              ...new Set(
                lessons.map(
                  (item) =>
                    clock.format(item.startTime) +
                    " · " +
                    (item.groupNames || "Clase"),
                ),
              ),
            ].map((label) => (
              <p key={label}>{label}</p>
            ))}
          </div>
          {!lessons.length && <p>No hay clases programadas este mes.</p>}
          <More {...classes.more} />
        </>
      )}
    </>
  );
}
