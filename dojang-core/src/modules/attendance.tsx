import { Loading } from "../components/ui/loading";
import { Belt } from "../components/ui/belt";
import { rankCode, type RankCode } from "../ranks";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Status } from "@/components/ui/common";
import { Suspense, lazy, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Ellipsis, ScanLine } from "lucide-react";
import { z } from "zod";
import { api, rpc, type Lesson, type Mark } from "../client/client";
import {
  Heading,
  State,
  Empty,
  Row,
  Modal,
  useAction,
} from "../components/ui/common";
import { EditForm, reason } from "../components/ui/form";
import { useView } from "../lib/navigation";
import { full, label, localDate } from "../lib/format";
const Scanner = lazy(() => import("./scanner"));
type RosterProps = { lesson: Lesson; scan?: boolean };
type Status = "present" | "absent" | "excused";
const marks: Status[] = ["present", "absent", "excused"];
const eventSchema = z.object({
  revision: z.number(),
  state: z.string(),
  items: z.array(
    z.object({
      nextRankId: rankCode.nullable(),
      alternateRankId: rankCode.nullable(),
      studentId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      revision: z.number().nullable(),
      status: z.string().nullable(),
      method: z.string().nullable(),
    }),
  ),
});
function useRoster(lesson: Lesson) {
  const { can, online } = useView(),
    client = useQueryClient(),
    classId = lesson.id;
  const active = lesson.state === "active",
    allowed = can("attendance.getRoster");
  const options = api.attendance.getRoster.queryOptions({ input: { classId } });
  const roster = useQuery({
    ...options,
    enabled: allowed && (active || lesson.state === "completed"),
    staleTime: 0,
  });
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!online || !allowed || !active) return;
    const stream = new EventSource(
      "/rpc/v1/attendance/stream?classId=" + classId,
    );
    let last = -1;
    stream.addEventListener("roster", (ev) => {
      const next = eventSchema.safeParse(JSON.parse(ev.data));
      if (!next.success || next.data.revision < last) return;
      const data = next.data;
      last = data.revision;
      setConnected(true);
      if (data.state !== "active") {
        stream.close();
        void client.invalidateQueries();
        return;
      }
      client.setQueryData(
        api.attendance.getRoster.queryKey({ input: { classId } }),
        { items: data.items, nextCursor: null },
      );
    });
    stream.onerror = () => {
      setConnected(false);
      void client.invalidateQueries({
        queryKey: api.attendance.getRoster.queryKey({ input: { classId } }),
      });
    };
    return () => {
      stream.close();
      setConnected(false);
    };
  }, [active, allowed, online, classId, client]);
  return { roster, connected };
}
export function Roster(props: RosterProps) {
  const { can, online, go, school } = useView(),
    action = useAction(),
    lesson = props.lesson,
    classId = lesson.id;
  const { roster, connected } = useRoster(lesson);
  const [modal, show] = useState<
    "review" | "scan" | "reason" | "cancel" | "emergency" | "assessment" | null
  >(props.scan ? "scan" : null);
  const [assessmentTarget, setAssessmentTarget] = useState<RankCode>();
  const [selected, select] = useState<Mark>(),
    [pending, filter] = useState(false);
  const rows = roster.data?.items ?? [],
    left = rows.filter((r) => !r.status);
  const active = lesson.state === "active",
    ready = !!roster.data && online && connected && active && !roster.error;
  const complete = rows.length > 0 && !left.length;
  const close = () => {
    show(null);
    select(undefined);
  };
  const checkIn = async (studentId: string, status: Status) => {
    if (!ready) return;
    let message = label(status);
    return action.run(
      async () => {
        const result = await rpc.attendance.record({
          classId,
          studentId,
          status,
        });
        if (result.result === "already_recorded")
          message = "Ya había un registro para este alumno. Revisa la lista.";
      },
      () => message,
    );
  };
  async function scan(raw: string, barcode: boolean) {
    const link = !barcode && raw.startsWith(location.origin + "/id/");
    if (!ready || (!link && !rows.some((r) => r.studentId === raw)))
      return false;
    let message = "Asistencia registrada";
    const ok = await action.run(
      async () => {
        const result = await rpc.attendance.scanStudentId({
          classId,
          ...(link ? { cardUrl: raw } : { studentId: raw }),
          method: barcode ? "barcode" : "student_qr",
          idempotencyKey: crypto.randomUUID(),
        });
        if (result.result === "already_recorded")
          message = "Este carné ya tiene un registro en la lista.";
      },
      () => message,
    );
    if (ok) close();
    return ok;
  }
  const profile = useQuery({
    ...api.medical.getEmergencySummary.queryOptions({
      input: { studentId: selected?.studentId ?? "", classId },
    }),
    enabled: !!selected && modal === "emergency",
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
  if (lesson.state === "cancelled") return <Empty>Clase cancelada</Empty>;
  if (selected && modal === "emergency")
    return (
      <section className="student-file">
        <Heading title="Expediente" subtitle={full(selected)} back={close} />
        <div className="file-grid">
          <section className="file-emergency">
            <h2>Emergencias</h2>
            <State query={profile} shape="rows" count={2} />
            {profile.data && !profile.data.items.some((x) => x.contactName) && (
              <p>Sin contacto registrado.</p>
            )}
            {profile.data?.items.map(
              (x, i) =>
                x.contactName && (
                  <Row
                    key={i}
                    title={x.contactName}
                    detail={x.relationship}
                    end={
                      x.phone ? (
                        <a href={"tel:" + x.phone.replace(/[^+0-9]/g, "")}>
                          {x.phone}
                        </a>
                      ) : (
                        "Sin teléfono"
                      )
                    }
                  />
                ),
            )}
          </section>
          <section>
            <h2>Indicaciones para la clase</h2>
            {profile.data && (
              <>
                <Row
                  title="Alergias"
                  detail={profile.data.items[0]?.allergies || "Sin datos"}
                />
                <Row
                  title="Indicaciones"
                  detail={profile.data.items[0]?.instructions || "Sin datos"}
                />
              </>
            )}
          </section>
        </div>
      </section>
    );
  const cancel =
    can("classes.cancel") && ["scheduled", "active"].includes(lesson.state);
  const cancelModal = modal === "cancel" && (
    <EditForm
      title="Cancelar clase"
      button="Confirmar cancelación"
      close={close}
      fields={[reason]}
      submit={(v) => rpc.classes.cancel({ classId, reason: v.reason! })}
    />
  );
  if (lesson.state === "scheduled")
    return (
      <>
        <div className="planned">
          <CalendarDays size={32} />
          <h2>Clase programada</h2>
          <p>Al iniciar la clase se crea la lista de asistencia.</p>
        </div>
        {can("classes.start") && (
          <Button
            variant="action"
            className="w-full"
            busy={action.busy}
            disabled={!online}
            onClick={async () => {
              if (
                await action.run(async () => {
                  await rpc.classes.start({ classId });
                }, "Clase iniciada")
              )
                go(
                  "clases",
                  classId,
                  localDate(school.timezone, lesson.startTime),
                );
            }}
          >
            Iniciar clase <ArrowRight size={20} />
          </Button>
        )}
        {cancel && (
          <Button variant="link" onClick={() => show("cancel")}>
            Cancelar clase
          </Button>
        )}
        {cancelModal}
      </>
    );
  if (!can("attendance.getRoster"))
    return <Empty>Sin acceso a la lista.</Empty>;

  const controls = active && (
    <div className="tools">
      {can("attendance.scanStudentId") && (
        <Button
          variant="outline"
          disabled={!ready}
          onClick={() => show("scan")}
        >
          <ScanLine /> Escanear
        </Button>
      )}
      {can("attendance.finalize") && (
        <Button
          variant="action"
          disabled={!ready || !rows.length}
          onClick={() => show("review")}
        >
          Revisar y cerrar
        </Button>
      )}
    </div>
  );
  const counters = (
    <div className="counts">
      <div className="spread">
        <h2>Lista</h2>
        <span>
          {rows.length - left.length} de {rows.length}{" "}
          <span className="muted">
            {" "}
            · {complete ? "Completa" : left.length + " pendientes"}
          </span>
        </span>
      </div>
      <Progress
        aria-label="Lista registrada"
        max={rows.length || 1}
        value={rows.length - left.length}
      />
      <div className="stats">
        {marks.map((s, i) => (
          <div key={s}>
            <b>{rows.filter((r) => r.status === s).length}</b>
            {["Presentes", "Ausentes", "Justificadas"][i]}
          </div>
        ))}
      </div>
    </div>
  );
  const options = (r: Mark) => (
    <Button
      variant="ghost"
      size="icon"
      aria-label={"Opciones de " + full(r)}
      onClick={() => select(r)}
    >
      <Ellipsis />
    </Button>
  );
  return (
    <>
      <div className="split roster-view">
        <div>
          {controls}
          {roster.data && counters}
          {roster.data && roster.error && <State query={roster} />}
          {roster.data && active && !connected && (
            <Loading shape="connection" />
          )}
          {cancel && (
            <Button variant="link" onClick={() => show("cancel")}>
              Cancelar clase
            </Button>
          )}
        </div>
        <div>
          <ToggleGroup
            variant="outline"
            className="my-4"
            aria-label="Filtrar lista"
            value={[pending ? "pending" : "all"]}
            onValueChange={(v) => {
              if (v[0]) filter(v[0] === "pending");
            }}
          >
            <ToggleGroupItem value="all">Todos</ToggleGroupItem>
            <ToggleGroupItem value="pending">
              Sin marcar{roster.data && ` (${left.length})`}
            </ToggleGroupItem>
          </ToggleGroup>
          {!roster.data ? (
            <State query={roster} shape="roster" />
          ) : (
            !rows.length && <Empty>No hay estudiantes en la lista.</Empty>
          )}
          {(pending ? left : rows).map((r) => (
            <div key={r.studentId} className="mark-row">
              <div className="spread">
                <strong>{full(r)}</strong>
                {options(r)}
              </div>
              {r.status ? (
                <Status value={r.status} />
              ) : active && can("attendance.record") ? (
                <div className="mark-buttons">
                  {marks.map((s) => (
                    <Button
                      variant="outline"
                      key={s}
                      disabled={!ready || action.busy}
                      onClick={() => void checkIn(r.studentId, s)}
                    >
                      {label(s)}
                    </Button>
                  ))}
                </div>
              ) : (
                <small>Sin marcar</small>
              )}
            </div>
          ))}
        </div>
      </div>
      {selected && !modal && (
        <Modal title={full(selected)} close={close}>
          {selected.status && <p>{label(selected.status)}</p>}
          {selected.status &&
            can("attendance.correct") &&
            (active ||
            Date.now() <= lesson.endTime + school.correctionHours * 3600000 ? (
              <Button
                variant="outline"
                disabled={!online || (active && !ready)}
                onClick={() => show("reason")}
              >
                Corregir asistencia
              </Button>
            ) : (
              <p>Terminó el plazo para corregir la asistencia.</p>
            ))}
          {can("medical.getEmergencySummary") && (
            <Button
              variant="outline"
              onClick={() =>
                can("students.getProfile")
                  ? go("expediente", selected.studentId)
                  : show("emergency")
              }
            >
              Expediente · Emergencias
            </Button>
          )}
          {selected.nextRankId &&
            can("progress.recordEvaluation") &&
            can("progress.getEligibility") &&
            [selected.nextRankId, selected.alternateRankId].map(
              (target) =>
                target && (
                  <Button
                    key={target}
                    variant="outline"
                    onClick={() => {
                      setAssessmentTarget(target);
                      show("assessment");
                    }}
                  >
                    Evaluar técnica
                    {selected.alternateRankId ? <Belt code={target} /> : ""}
                  </Button>
                ),
            )}
          {!selected.status &&
            can("attendance.record") &&
            marks.map((s) => (
              <Button
                variant="outline"
                key={s}
                disabled={!ready || action.busy}
                onClick={async () => {
                  if (await checkIn(selected.studentId, s)) close();
                }}
              >
                {label(s)}
              </Button>
            ))}
        </Modal>
      )}
      {modal === "assessment" && selected && assessmentTarget && (
        <Evaluation
          to={assessmentTarget}
          studentId={selected.studentId}
          close={close}
        />
      )}
      {modal === "reason" && selected && (
        <EditForm
          title="Corregir asistencia"
          fields={[
            {
              name: "status",
              label: "Estado",
              options: marks
                .filter((s) => s !== selected.status)
                .map((s) => [s, label(s)]),
            },
            reason,
          ]}
          submit={(v) =>
            rpc.attendance.correct({
              classId,
              studentId: selected.studentId,
              revision: selected.revision!,
              reason: v.reason!,
              status: v.status as Status,
            })
          }
          close={close}
        />
      )}
      {modal === "review" && (
        <Modal title="Revisar y cerrar" close={close} busy={action.busy}>
          {roster.data && counters}
          <p>
            {left.length
              ? "Al cerrar, se marcarán como ausentes los " +
                left.length +
                " estudiantes pendientes."
              : "Se finalizará la clase y se cerrará el registro."}
          </p>
          <Button
            variant="action"
            busy={action.busy}
            disabled={!ready}
            onClick={async () => {
              if (
                await action.run(async () => {
                  await rpc.attendance.finalize({
                    classId,
                    markRemainingAbsent: left.length > 0,
                  });
                }, "Clase finalizada")
              ) {
                close();
                go("clases");
              }
            }}
          >
            {left.length ? "Marcar ausentes y cerrar" : "Confirmar cierre"}
          </Button>
        </Modal>
      )}
      {modal === "scan" && active && can("attendance.scanStudentId") && (
        <Suspense
          fallback={
            <Modal title="Escanear carné" close={close}>
              <Loading shape="scanner" />
            </Modal>
          }
        >
          <Scanner close={close} onScan={scan} />
        </Suspense>
      )}
      {cancelModal}
    </>
  );
}
function Evaluation(props: {
  to: z.infer<typeof rankCode>;
  studentId: string;
  close: () => void;
}) {
  const q = useQuery(
    api.progress.getEligibility.queryOptions({
      input: { studentId: props.studentId, to: props.to },
    }),
  );
  return (
    <EditForm
      title="Evaluar técnica"
      close={props.close}
      fields={[
        {
          name: "requirementId",
          label: "Técnica",
          source: q,
          options:
            q.data?.requirements
              .filter(
                (r) =>
                  !["classes", "minutes", "days", "months"].includes(r.unit),
              )
              .map((r) => [r.id, r.name]) ?? [],
        },
        { name: "level", label: "Nivel o repeticiones", type: "number" },
      ]}
      submit={(v) =>
        rpc.progress.recordEvaluation({
          studentId: props.studentId,
          requirementId: v.requirementId!,
          level: Number(v.level),
        })
      }
    ></EditForm>
  );
}
