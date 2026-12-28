import { Cycle } from "./shinsa";
import { isShinsa, shinsa, theoryIndex, theoryMinimum } from "../lib/shinsa";
import { StudentName } from "./student-name";
import { Belt, RankTitle } from "../components/ui/belt";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { belts, rankCode, rankPaths } from "../ranks";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button, ButtonLink } from "@/components/ui/button";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, rpc, type Item } from "../client/client";
import { usePages } from "../client/pages";
import { useView } from "../lib/navigation";
import { label } from "../lib/format";
import {
  Row,
  Heading,
  State,
  Empty,
  More,
  Modal,
  useAction,
} from "../components/ui/common";
import { EditForm, type Field, reason } from "../components/ui/form";

type Candidate = Item<typeof rpc.examinations.getRoster>;
type Exam = Awaited<ReturnType<typeof rpc.examinations.get>>;
type CandidateProps = { student: Candidate; exam: Exam; close: () => void };
function CandidateDetails({ student, exam, close }: CandidateProps) {
  const { can, fmt } = useView();
  const [step, set] = useState("");
  const { studentId } = student,
    examId = exam.id;
  const official = isShinsa(exam.rubric);
  const grades = usePages(
    ["exam-grades", examId, studentId],
    (cursor) => rpc.examinations.getGrades({ examId, studentId, cursor }),
    !!exam.rubric && can("examinations.getGrades"),
  );
  const allow = student.success === null && exam.state === "scheduled";
  const readiness = useQuery({
    ...api.progress.getEligibility.queryOptions({
      input: { studentId, to: student.toRank, examId },
    }),
    enabled: allow,
  });
  if (step === "grade" && exam.rubric) {
    const criteria = exam.rubric.criteria;
    return (
      <EditForm
        title={<StudentName student={student} />}
        fields={[
          ...criteria.map((c, i): Field => ({
            name: "score" + i,
            label:
              c.name +
              (official
                ? " · Máx. " +
                  c.weight +
                  (i === theoryIndex ? " (mínimo 16)" : "")
                : " · " + c.weight + " %"),
            type: "number",
            max: official ? c.weight : 100,
          })),
        ]}
        submit={(v) =>
          rpc.examinations.grade({
            examId,
            studentId,
            scores: criteria.map((_, i) => Number(v["score" + i])),
          })
        }
        close={close}
        button="Guardar calificación"
      />
    );
  }
  const grade = grades.items[0];
  const sufficient =
    official &&
    grade &&
    grade.score >= shinsa.passingScore &&
    (grade.scores[theoryIndex] ?? 0) >= theoryMinimum;
  if (step === "result")
    return (
      <EditForm
        title={<StudentName student={student} />}
        fields={[
          {
            name: "result",
            label: "Resultado",
            options: [
              ...(sufficient && readiness.data?.eligible
                ? [["yes", "Aprobado"] as [string, string]]
                : []),
              ["no", "No aprobado"],
            ],
          },
          ...[
            ["honorable", "Conducta honorable dentro y fuera del dojang"],
            ["principles", "Cumple los principios del Taekwondo"],
            ["endorsed", "Aval del Maestro"],
          ].map(([name, label]): Field => ({
            name: name!,
            label: label!,
            optional: true,
            showFor: { name: "result", values: ["yes"] },
            options: [["yes", "Confirmado"]],
          })),
          {
            name: "notes",
            label: "Observaciones",
            optional: true,
            type: "textarea",
          },
        ]}
        close={close}
        button="Confirmar resultado"
        submit={(v) =>
          rpc.examinations.recordResult({
            studentId,
            examId,
            passed: v.result === "yes",
            honorable: v.honorable === "yes",
            principles: v.principles === "yes",
            endorsed: v.endorsed === "yes",
            observations: v.notes || undefined,
          })
        }
      >
        <p>
          {!readiness.data?.eligible &&
            "Faltan requisitos de ascenso. Solo puedes registrar un resultado no aprobado. "}
          El resultado queda registrado de forma permanente. Verifica el grado y
          la calificación antes de continuar.
        </p>
      </EditForm>
    );
  if (step === "withdraw")
    return (
      <EditForm
        title={<StudentName student={student} prefix="Retirar a " />}
        fields={[reason]}
        close={close}
        submit={(v) =>
          rpc.examinations.withdraw({ studentId, examId, reason: v.reason! })
        }
      />
    );
  return (
    <Modal title={<StudentName student={student} />} close={close}>
      <p>
        {studentId} · {student.gradeCount} evaluaciones
      </p>
      {allow && (
        <Cycle studentId={studentId} to={student.toRank} examId={examId} />
      )}
      {grade && official && !sufficient && (
        <p>Para aprobar se requieren 80/100 en total y 16/20 en teoría.</p>
      )}
      <ButtonLink
        variant="default"
        target="_blank"
        rel="noreferrer"
        href={"/files/exam-sheet/" + studentId + "/" + examId}
      >
        Hoja de evaluación
      </ButtonLink>
      {student.success && !student.corrected && (
        <ButtonLink
          variant="default"
          href={"/files/certificate/" + studentId + "/" + examId}
          target="_blank"
          rel="noreferrer"
        >
          Certificado
        </ButtonLink>
      )}
      {exam.rubric && can("examinations.getGrades") && (
        <>
          <State query={grades} />
          {grades.items.map((g, index) => {
            return (
              <Row
                key={index}
                title="Evaluación"
                end={g.score + " / 100"}
                detail={exam.rubric?.criteria
                  .map((c, i) => c.name + " " + g.scores[i])
                  .join(" · ")}
              />
            );
          })}
          <More {...grades.more} />
        </>
      )}
      {student.corrected && <p>Resultado corregido</p>}
      {allow && (
        <>
          {exam.rubric && !student.gradeCount && can("examinations.grade") && (
            <Button
              variant="outline"
              disabled={exam.date > fmt.today}
              onClick={() => set("grade")}
            >
              Calificar
            </Button>
          )}
          {can("examinations.recordResult") && (
            <Button
              variant="action"
              disabled={!grade || !readiness.data || exam.date > fmt.today}
              onClick={() => set("result")}
            >
              Registrar resultado
            </Button>
          )}
        </>
      )}
      {allow && can("examinations.withdraw") && (
        <Button variant="outline" onClick={() => set("withdraw")}>
          Retirar del examen
        </Button>
      )}
    </Modal>
  );
}
function RegisterStudent({ exam, close }: { exam: Exam; close: () => void }) {
  const { can } = useView();
  const [studentId, select] = useState("");
  const student = useQuery({
    ...api.students.get.queryOptions({ input: { studentId } }),
    enabled: !!studentId && can("students.get"),
  });
  if (!studentId)
    return (
      <Modal title="Inscribir alumno" close={close}>
        <form
          className="edit"
          onSubmit={(e) => {
            e.preventDefault();
            select(
              String(
                new FormData(e.currentTarget).get("student"),
              ).toUpperCase(),
            );
          }}
        >
          <Label>
            Código del alumno
            <Input
              name="student"
              required
              pattern="[Jj][Dd][Kk]-[0-9A-HJ-KM-NP-TV-Za-hj-km-np-tv-z]{8}"
              placeholder="JDK-XXXXXXXX"
              autoCapitalize="characters"
            />
          </Label>
          <Button type="submit">Continuar</Button>
        </form>
      </Modal>
    );
  const current = belts.find((b) => b.code === student.data?.currentRank);
  const targets = current
    ? belts.filter((b) => current.next.includes(b.code))
    : belts;
  if ((can("students.get") && !student.data) || !targets.length)
    return (
      <Modal title="Inscribir alumno" close={close}>
        {can("students.get") && <State query={student} shape="select" />}
        {!targets.length && (
          <Empty>El alumno ya alcanzó el último grado.</Empty>
        )}
        <Button variant="outline" onClick={() => select("")}>
          Cambiar alumno
        </Button>
      </Modal>
    );
  const fields: Field[] = [
    {
      name: "to",
      label: "Grado al que aspira",
      initial: targets.length === 1 ? targets[0]!.code : "",
      options: targets.map((b) => [b.code, b.name]),
    },
  ];
  return (
    <EditForm
      key={studentId}
      title="Inscribir alumno"
      close={close}
      fields={fields}
      submit={(v) =>
        rpc.examinations.register({
          examId: exam.id,
          studentId,
          to: rankCode.parse(v.to),
        })
      }
    >
      <p>
        {student.data ? <StudentName student={student.data} /> : studentId} ·{" "}
        {current?.name}
      </p>
      <Button variant="link" onClick={() => select("")}>
        Cambiar alumno
      </Button>
    </EditForm>
  );
}
function ExamRoster({ examId }: { examId: string }) {
  const { fmt, can, go } = useView();
  const [step, set] = useState(""),
    close = () => set("");
  const q = useQuery(api.examinations.get.queryOptions({ input: { examId } }));
  const roster = usePages(
    ["candidates", examId],
    (cursor) => rpc.examinations.getRoster({ examId, cursor }),
    can("examinations.getRoster"),
  );

  const action = useAction();
  const exam = q.data,
    student = roster.items.find((r) => r.studentId === step);
  if (!exam)
    return (
      <>
        <Heading title="Examen" back={() => go("exam")} />
        <State query={q} shape="exam" />
      </>
    );
  const { revision } = exam;
  return (
    <>
      <Heading
        title={exam.name}
        subtitle={[fmt.date(exam.date), label(exam.state)].join(" · ")}
        back={() => go("exam")}
      />
      <div className="split">
        <div className="stack">
          {exam.rubric && (
            <>
              <h2>Rúbrica · mínimo {exam.rubric.passingScore}</h2>
              {exam.rubric.criteria.map((c) => (
                <Row
                  key={c.name}
                  title={c.name}
                  end={c.weight + (isShinsa(exam.rubric) ? " pts" : " %")}
                />
              ))}
            </>
          )}
          {exam.state === "scheduled" && (
            <>
              {can("examinations.register") && can("ranks.list") && (
                <Button variant="default" onClick={() => set("register")}>
                  Inscribir alumno
                </Button>
              )}
              {can("examinations.reschedule") && (
                <Button variant="outline" onClick={() => set("move")}>
                  Cambiar fecha
                </Button>
              )}
              {can("examinations.close") && (
                <ConfirmButton
                  title="¿Finalizar el examen?"
                  action="Finalizar"
                  variant="outline"
                  disabled={action.busy}
                  onConfirm={() => {
                    void action.run(async () => {
                      await rpc.examinations.close({ examId, revision });
                    });
                  }}
                >
                  Finalizar examen
                </ConfirmButton>
              )}
              {can("examinations.cancel") && (
                <Button variant="outline" onClick={() => set("cancel")}>
                  Cancelar examen
                </Button>
              )}
            </>
          )}
        </div>
        {can("examinations.getRoster") && (
          <div>
            <h2>Participantes</h2>
            <State query={roster} shape="people" />
            {roster.items.map((r) => (
              <Row
                key={r.studentId}
                title={<StudentName student={r} />}
                detail={<Belt code={r.toRank} />}
                end={
                  r.success === null
                    ? "Pendiente"
                    : r.success
                      ? "Aprobado"
                      : "No aprobado"
                }
                onClick={() => set(r.studentId)}
              />
            ))}
            {roster.data && !roster.items.length && (
              <Empty>Sin inscripciones.</Empty>
            )}
            <More {...roster.more} />
          </div>
        )}
      </div>
      {student && (
        <CandidateDetails exam={exam} student={student} close={close} />
      )}
      {step === "register" && <RegisterStudent exam={exam} close={close} />}
      {step === "move" && (
        <EditForm
          title="Cambiar fecha"
          close={close}
          fields={[
            {
              name: "date",
              type: "date",
              label: "Nueva fecha",
              initial: exam.date,
            },
            reason,
          ]}
          submit={(v) =>
            rpc.examinations.reschedule({
              examId,
              revision,
              date: v.date!,
              reason: v.reason!,
            })
          }
        />
      )}
      {step === "cancel" && (
        <EditForm
          title="Cancelar examen"
          close={close}
          fields={[reason]}
          submit={(v) =>
            rpc.examinations.cancel({ examId, revision, reason: v.reason! })
          }
        />
      )}
    </>
  );
}
function NewExam({ series, close }: { series: boolean; close: () => void }) {
  const fields: Field[] = [
    { name: "name", label: "Nombre" },
    {
      name: "date",
      label: series ? "Primera fecha" : "Fecha",
      type: "date",
    },
  ];
  if (series)
    fields.push({
      name: "end",
      label: "Fin de la serie",
      type: "date",
      optional: true,
    });
  return (
    <EditForm
      title={series ? "Nuevo ciclo" : "Nuevo examen"}
      close={close}
      fields={fields}
      submit={async (v) => {
        const common = { name: v.name! };
        if (series)
          await rpc.examinations.createSeries({
            ...common,
            firstDate: v.date!,
            intervalMonths: 4,
            endDate: v.end || undefined,
          });
        else await rpc.examinations.create({ ...common, date: v.date! });
      }}
    >
      <p>Shinsa · Cada 4 meses. Mínimo de 80/100 y 16/20 en teoría.</p>
      <details>
        <summary className="cursor-pointer">Rúbrica oficial</summary>
        {shinsa.criteria.map((c) => (
          <Row key={c.name} title={c.name} end={c.weight + " pts"} />
        ))}
      </details>
    </EditForm>
  );
}
export default function Exams() {
  const { id, can, fmt, go } = useView();
  const [step, set] = useState(""),
    close = () => set("");
  const q = usePages(
    ["exams"],
    (cursor) => rpc.examinations.list({ cursor, sort: "desc" }),
    !id,
  );
  const series = usePages(
    ["series"],
    (cursor) => rpc.examinations.listSeries({ cursor }),
    step === "cycles",
  );
  const ending = series.items.find((r) => step === "end-" + r.id);
  const rules = usePages(
    ["rules"],
    (cursor) => rpc.examinations.listRules({ cursor, limit: 100 }),
    step === "rules",
  );
  if (id && can("examinations.get")) return <ExamRoster examId={id} />;
  return (
    <>
      <Heading title="Exámenes">
        {can("examinations.create") && (
          <Button variant="action" onClick={() => set("exam")}>
            Nuevo examen
          </Button>
        )}
      </Heading>
      <div className="tools exam-tools">
        {can("examinations.createSeries") && (
          <Button variant="outline" onClick={() => set("series")}>
            Nuevo ciclo
          </Button>
        )}
        {can("examinations.listSeries") && (
          <Button variant="outline" onClick={() => set("cycles")}>
            Ver ciclos
          </Button>
        )}
        {can("examinations.setRule") && (
          <Button variant="outline" onClick={() => set("rules")}>
            Ciclos por grado
          </Button>
        )}
      </div>
      <State query={q} shape="agenda" />
      {q.items.map((r) => (
        <Row
          key={r.id}
          title={r.name}
          detail={fmt.date(r.date) + (r.cycle ? " · Ciclo " + r.cycle : "")}
          end={label(r.state)}
          onClick={can("examinations.get") ? () => go("exam", r.id) : undefined}
        />
      ))}
      <More {...q.more} />
      {q.data && !q.items.length && (
        <Empty
          icon={CalendarDays}
          hint={
            can("examinations.create")
              ? "Programa una fecha individual o crea un ciclo recurrente."
              : "Las próximas evaluaciones aparecerán aquí."
          }
        >
          No hay exámenes programados.
        </Empty>
      )}
      {(step === "exam" || step === "series") && (
        <NewExam series={step === "series"} close={close} />
      )}
      {step === "cycles" && (
        <Modal title="Ciclos de examen" close={close}>
          <State query={series} />
          {series.items.map((r) => (
            <Row
              key={r.id}
              title={r.name}
              detail={
                fmt.date(r.firstDate) + " · cada " + r.intervalMonths + " meses"
              }
              end={
                r.endDate
                  ? fmt.date(r.endDate)
                  : can("examinations.endSeries") && (
                      <Button
                        variant="outline"
                        onClick={() => set("end-" + r.id)}
                      >
                        Finalizar
                      </Button>
                    )
              }
            />
          ))}
          <More {...series.more} />
          {series.data && !series.items.length && (
            <Empty>Sin ciclos configurados.</Empty>
          )}
        </Modal>
      )}
      {ending && (
        <EditForm
          title={"Finalizar · " + ending.name}
          close={close}
          fields={[{ name: "date", label: "Último día", type: "date" }, reason]}
          submit={(v) =>
            rpc.examinations.endSeries({
              seriesId: ending.id,
              revision: ending.revision,
              endDate: v.date!,
              reason: v.reason!,
            })
          }
        />
      )}
      {step === "rules" && (
        <Modal title="Ciclos por grado" close={close}>
          <State query={rules} shape="belt" />
          {rankPaths.map((r) => (
            <Row
              key={r.key}
              title={<RankTitle title={r.name} />}
              end={
                rules.items.find(
                  (x) => x.fromRank === r.id && x.toRank === r.nextRankId,
                )?.minimumCycles ?? 0
              }
              onClick={() => set(r.key)}
            />
          ))}
          <More {...rules.more} />
        </Modal>
      )}
      {rankPaths
        .filter((r) => r.key === step)
        .map((r) => (
          <EditForm
            key={r.id}
            title={r.name}
            fields={[
              {
                name: "min",
                label: "Ciclos requeridos",
                type: "number",
                max: 120,
              },
            ]}
            close={close}
            submit={(v) =>
              rpc.examinations.setRule({
                from: r.id,
                to: r.nextRankId,
                minimumCycles: Number(v.min),
                revision:
                  rules.items.find(
                    (x) => x.fromRank === r.id && x.toRank === r.nextRankId,
                  )?.revision ?? 0,
              })
            }
          />
        ))}
    </>
  );
}
