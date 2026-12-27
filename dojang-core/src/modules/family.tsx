import { Delayed, PageLoading } from "../components/ui/loading";
import { Belt } from "../components/ui/belt";
import { Button, ButtonLink } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "../components/ui/skeleton";
import Statement from "./billing";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Download, IdCard } from "lucide-react";
import { api, rpc, type FamilyStudent } from "../client/client";
import { State, Empty, Row, Heading, More } from "../components/ui/common";
import { useView, type Page, titles } from "../lib/navigation";
import { full, label, localDate } from "../lib/format";
import { usePages } from "../client/pages";
import { Agenda, Banner } from "./classes";
import StudentCard from "./student-card";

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
        <Empty>Aún no hay registros.</Empty>
      )}
      <More {...query.more} />
    </>
  );
}
function Linked(props: { student: FamilyStudent }) {
  const { page, fmt, go, school, can, role } = useView(),
    { student } = props,
    { studentId } = student;
  const home = page === "hoy";
  const money =
    can("billing.getStudentBalance") &&
    (role === "guardian" ? student.dependent : student.adult);
  const classes = usePages(
    ["schedule", studentId, fmt.today],
    (cursor) => rpc.me.getSchedule({ studentId, startDate: fmt.today, cursor }),
    can("me.getSchedule") && (home || page === "horario"),
  );
  const balance = useQuery({
    ...api.billing.getStudentBalance.queryOptions({ input: { studentId } }),
    enabled: money && home,
    staleTime: 15000,
  });
  const current = classes.items.find((l) => l.endTime > Date.now());

  if (page === "carne") return <StudentCard studentId={studentId} />;
  if (page === "pagos")
    return money ? (
      <Statement family={studentId} />
    ) : (
      <Empty>Consulta con tu responsable.</Empty>
    );
  if (page === "horario")
    return (
      <>
        <State query={classes} shape="agenda" />
        {classes.data && <Agenda items={classes.items} readOnly />}
        <More {...classes.more} />
      </>
    );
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
        {money && (
          <section>
            <State query={balance} shape="balance" />
            {balance.data?.items.map((m) => (
              <Row
                key={m.currency}
                title="Saldo pendiente"
                end={<b>{fmt.money(m.outstanding, m.currency)}</b>}
              />
            ))}
            <Button variant="link" onClick={() => go("pagos")}>
              Ver estado de cuenta
              <ArrowRight size={17} />
            </Button>
          </section>
        )}
      </div>
      <section>
        <h2>{full(student)}</h2>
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
      <div className={page === "hoy" ? "" : "reading"}>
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
    <div className={page === "hoy" ? "" : "reading"}>
      {page !== "hoy" && (
        <Heading
          title={titles[page]}
          subtitle={page === "carne" ? undefined : full(student)}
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
