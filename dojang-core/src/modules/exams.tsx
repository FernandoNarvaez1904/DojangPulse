import { Belt, RankTitle } from "../components/ui/belt";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { belts, rankCode, rankPaths } from "../ranks";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button, ButtonLink } from "@/components/ui/button";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, rpc, type Item, UserError } from "../client/client";
import { usePages } from "../client/pages";
import { useView } from "../lib/navigation";
import { full, label, toMinor } from "../lib/format";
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
  const { school, can, role } = useView();
  const [step, set] = useState("");
  const { studentId } = student,
    examId = exam.id;
  const grades = usePages(
    ["exam-grades", examId, studentId],
    (cursor) => rpc.examinations.getGrades({ examId, studentId, cursor }),
    !!exam.rubric && can("examinations.getGrades"),
  );
  const examiner: Field = {
    name: "coach",
    label: "Examinador",
    options: exam.examiners
      .filter((c) => role === "admin" || c.coachId === school.coachId)
      .map((c) => [c.coachId, full(c)]),
    initial: school.coachId ?? undefined,
  };
  const allow = student.success === null && exam.state === "scheduled";
  if (step === "grade" && exam.rubric) {
    const criteria = exam.rubric.criteria;
    return (
      <EditForm
        title={full(student)}
        fields={[
          examiner,
          ...criteria.map((c, i): Field => ({
            name: "score" + i,
            label: c.name + " · " + c.weight + " %",
            type: "number",
            max: 100,
          })),
        ]}
        submit={(v) =>
          rpc.examinations.grade({
            examId,
            studentId,
            coachId: v.coach!,
            scores: criteria.map((_, i) => Number(v["score" + i])),
          })
        }
        close={close}
        button="Guardar calificación"
      />
    );
  }
  if (step === "result")
    return (
      <EditForm
        title={full(student)}
        fields={[
          examiner,
          {
            name: "result",
            label: "Resultado",
            options: [
              ["yes", "Aprobado"],
              ["no", "No aprobado"],
            ],
          },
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
            coachId: v.coach!,
            passed: v.result === "yes",
            observations: v.notes || undefined,
          })
        }
      >
        <p>
          El resultado queda registrado de forma permanente. Verifica el grado y
          la calificación antes de continuar.
        </p>
      </EditForm>
    );
  if (step === "withdraw")
    return (
      <EditForm
        title={"Retirar a " + full(student)}
        fields={[reason]}
        close={close}
        submit={(v) =>
          rpc.examinations.withdraw({ studentId, examId, reason: v.reason! })
        }
      />
    );
  return (
    <Modal title={full(student)} close={close}>
      <p>
        {studentId} · {student.gradeCount} evaluaciones
      </p>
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
          {grades.items.map((g) => {
            const coach = exam.examiners.find((c) => c.coachId === g.coachId);
            return (
              <Row
                key={g.coachId}
                title={coach ? full(coach) : g.coachId}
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
      {allow && !!examiner.options?.length && (
        <>
          {exam.rubric && can("examinations.grade") && (
            <Button variant="outline" onClick={() => set("grade")}>
              Calificar
            </Button>
          )}
          {can("examinations.recordResult") && (
            <Button
              variant="action"
              disabled={
                !!exam.rubric && student.gradeCount < exam.examiners.length
              }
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
  const { can, fmt, school } = useView();
  const [studentId, select] = useState("");
  const student = useQuery({
    ...api.students.get.queryOptions({ input: { studentId } }),
    enabled: !!studentId && can("students.get"),
  });
  const plans = useQuery({
    ...api.memberships.list.queryOptions({
      input: {
        studentId,
        startDate: exam.date,
        endDate: exam.date,
        paused: false,
        limit: 100,
      },
    }),
    enabled: !!studentId && !!exam.feeMinor && can("memberships.list"),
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
  const options =
    plans.data?.items.filter((m) => m.currency === school.currency) ?? [];
  if (
    (can("students.get") && !student.data) ||
    (exam.feeMinor && !plans.data) ||
    !targets.length ||
    (exam.feeMinor && !options.length)
  )
    return (
      <Modal title="Inscribir alumno" close={close}>
        {can("students.get") && <State query={student} shape="select" />}
        {!!exam.feeMinor &&
          (can("memberships.list") ? (
            <State query={plans} shape="select" />
          ) : (
            <Empty>Se necesita acceso a las membresías.</Empty>
          ))}
        {plans.data && !options.length && (
          <Empty>No hay una membresía activa para esta fecha.</Empty>
        )}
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
  if (exam.feeMinor)
    fields.push({
      name: "membership",
      label: "Membresía",
      initial: options.length === 1 ? options[0]!.id : "",
      options: options.map((m) => [m.id, m.plan]),
    });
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
          membershipId: v.membership,
        })
      }
    >
      <p>
        {student.data ? full(student.data) : studentId} · {current?.name}
      </p>
      <p>Cuota de examen · {fmt.money(exam.feeMinor)}</p>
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

  const coaches = useQuery({
    ...api.instructors.list.queryOptions({ input: { limit: 100 } }),
    enabled: step === "assign",
  });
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
        subtitle={[
          fmt.date(exam.date),
          fmt.money(exam.feeMinor),
          label(exam.state),
        ].join(" · ")}
        back={() => go("exam")}
      />
      <div className="split">
        <div className="stack">
          <h2>Examinadores</h2>
          {exam.examiners.map((e) => (
            <Row key={e.coachId} title={full(e)} />
          ))}
          {exam.rubric && (
            <>
              <h2>Rúbrica · mínimo {exam.rubric.passingScore}</h2>
              {exam.rubric.criteria.map((c) => (
                <Row key={c.name} title={c.name} end={c.weight + " %"} />
              ))}
            </>
          )}
          {exam.state === "scheduled" && (
            <>
              {can("examinations.assignExaminer") && (
                <Button variant="outline" onClick={() => set("assign")}>
                  Asignar examinador
                </Button>
              )}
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
                title={full(r)}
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
      {step === "assign" && (
        <EditForm
          title="Asignar examinador"
          close={close}
          fields={[
            {
              name: "coach",
              label: "Instructor",
              source: coaches,
              options:
                coaches.data?.items.map((r) => [r.studentId, full(r)]) ?? [],
            },
          ]}
          submit={(v) =>
            rpc.examinations.assignExaminer({ examId, coachId: v.coach! })
          }
        ></EditForm>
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
  const { school } = useView();
  const fields: Field[] = [
    { name: "name", label: "Nombre" },
    { name: "date", label: series ? "Primera fecha" : "Fecha", type: "date" },
    {
      name: "fee",
      label: "Cuota en " + school.currency,
      type: "money",
      initial: "0",
    },
  ];
  if (series)
    fields.push(
      {
        name: "interval",
        label: "Cada cuántos meses",
        type: "number",
        min: 1,
        max: 36,
        initial: "4",
      },
      { name: "end", label: "Fin de la serie", type: "date", optional: true },
    );
  fields.push(
    {
      name: "criteria",
      label: "Criterios y pesos · uno por línea, suma 100",
      optional: true,
      type: "textarea",
      placeholder: "Técnica 60\nPoomsae 40",
    },
    {
      name: "pass",
      label: "Puntaje mínimo",
      type: "number",
      min: 1,
      max: 100,
      initial: "70",
    },
  );
  return (
    <EditForm
      title={series ? "Nuevo ciclo" : "Nuevo examen"}
      close={close}
      fields={fields}
      submit={async (v) => {
        const criteria = v.criteria?.split("\n").map((s) => {
          const parts = s.trim().split(/\s+/),
            weight = Number(parts.pop());
          return { name: parts.join(" "), weight };
        });
        if (
          criteria &&
          (criteria.some((c) => !c.name || c.weight < 1) ||
            criteria.reduce((a, c) => a + c.weight, 0) !== 100)
        )
          throw new UserError(
            "Indica un nombre y un peso por línea. La suma debe ser 100.",
          );
        const common = {
          name: v.name!,
          feeMinor: toMinor(v.fee!, school.precision),
          rubric: criteria
            ? { criteria, passingScore: Number(v.pass) }
            : undefined,
        };
        if (series)
          await rpc.examinations.createSeries({
            ...common,
            firstDate: v.date!,
            intervalMonths: Number(v.interval),
            endDate: v.end || undefined,
          });
        else await rpc.examinations.create({ ...common, date: v.date! });
      }}
    />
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
      <Heading title="Exámenes" />
      <div className="tools">
        {can("examinations.create") && (
          <Button variant="action" onClick={() => set("exam")}>
            Nuevo examen
          </Button>
        )}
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
      {q.data && !q.items.length && <Empty>No hay exámenes programados.</Empty>}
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
