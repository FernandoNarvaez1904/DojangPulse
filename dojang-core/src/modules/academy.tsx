import { Belt } from "../components/ui/belt";
import { rankCode } from "../ranks";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Plus } from "lucide-react";
import { rpc } from "../client/client";
import { useView, titles } from "../lib/navigation";
import { full } from "../lib/format";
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
import { usePages } from "../client/pages";
import { StudentEditor } from "./students";

const name: Field = { name: "name", label: "Nombre" };
export const studentField: Field = {
  name: "studentId",
  label: "Código del alumno",
  placeholder: "JDK-XXXXXXXX",
};
type Input<F extends (...args: never[]) => unknown> = Parameters<F>[0];
function GroupRoster(props: { id: string; name: string; close: () => void }) {
  const { can, go } = useView();
  const roster = usePages(["group", props.id], (cursor) =>
    rpc.groups.getRoster({ groupId: props.id, cursor }),
  );
  const [add, start] = useState(false);
  const action = useAction();
  if (add)
    return (
      <EditForm
        title={"Inscribir · " + props.name}
        close={() => start(false)}
        fields={[studentField]}
        submit={(v) =>
          rpc.enrollment.create({
            studentId: v.studentId!.toUpperCase(),
            groupId: props.id,
          })
        }
      />
    );
  return (
    <Modal title={props.name} close={props.close}>
      <State query={roster} shape="people" />
      {can("enrollment.create") && (
        <Button variant="default" onClick={() => start(true)}>
          Inscribir alumno
        </Button>
      )}
      {roster.items.map((r) => (
        <Row
          key={r.studentId}
          title={
            can("students.list") ? (
              <Button variant="link" onClick={() => go("alumnos", r.studentId)}>
                {full(r)}
              </Button>
            ) : (
              full(r)
            )
          }
          detail={r.studentId}
          end={
            can("enrollment.remove") && (
              <ConfirmButton
                title={"¿Retirar a " + full(r) + " del grupo?"}
                action="Retirar"
                disabled={action.busy}
                destructive
                variant="outline"
                onConfirm={() => {
                  void action.run(async () => {
                    await rpc.enrollment.remove({
                      groupId: props.id,
                      studentId: r.studentId,
                    });
                  });
                }}
              >
                Retirar
              </ConfirmButton>
            )
          }
        />
      ))}
      {!roster.items.length && roster.data && (
        <Empty>Sin alumnos inscritos.</Empty>
      )}
      <More {...roster.more} />
    </Modal>
  );
}
function Requirements(props: { id: string; name: string; close: () => void }) {
  const [add, start] = useState(false),
    { can } = useView();
  const items = usePages(["requirements", props.id], (cursor) =>
    rpc.requirements.list({ rankId: rankCode.parse(props.id), cursor }),
  );
  if (add)
    return (
      <EditForm
        title="Nuevo requisito"
        close={() => start(false)}
        fields={[
          name,
          { name: "level", label: "Meta", type: "number" },
          {
            name: "unit",
            label: "Unidad",
            options: [
              ["level", "Nivel"],
              ["classes", "Clases"],
              ["days", "Días"],
              ["months", "Meses"],
              ["minutes", "Minutos"],
              ["repetitions", "Repeticiones"],
            ],
          },
        ]}
        submit={(v) =>
          rpc.requirements.create({
            rankId: rankCode.parse(props.id),
            name: v.name!,
            level: Number(v.level),
            unit: v.unit as Input<typeof rpc.requirements.create>["unit"],
          })
        }
      />
    );
  return (
    <Modal title={props.name} close={props.close}>
      <State query={items} />
      {items.items.map((r) => (
        <Row
          key={r.id}
          title={r.name}
          detail={r.id}
          end={r.levelNeeded + " " + r.unit}
        />
      ))}
      <More {...items.more} />
      {can("requirements.create") && (
        <Button variant="outline" onClick={() => start(true)}>
          Agregar requisito
        </Button>
      )}
    </Modal>
  );
}
function Memberships() {
  const { fmt, can } = useView(),
    action = useAction();
  const [id, set] = useState("");
  const ready = /^JDK-[0-9A-HJKMNP-TV-Z]{8}$/.test(id);
  const items = usePages(
    ["memberships", id],
    (cursor) => rpc.memberships.list({ studentId: id, cursor }),
    ready,
  );
  return (
    <>
      <Label>
        Código del alumno
        <Input
          placeholder="JDK-XXXXXXXX"
          value={id}
          onChange={(e) => set(e.target.value.trim().toUpperCase())}
        />
      </Label>
      {ready && (
        <>
          <State query={items} />
          {items.items.map((m) => (
            <Row
              key={m.id}
              title={m.plan}
              detail={
                fmt.money(m.monthlyFeeMinor, m.currency) +
                " · " +
                fmt.date(m.startsOn)
              }
              end={
                can(m.paused ? "memberships.resume" : "memberships.pause") && (
                  <Button
                    variant="outline"
                    busy={action.busy}
                    onClick={() =>
                      void action.run(async () => {
                        await (
                          m.paused
                            ? rpc.memberships.resume
                            : rpc.memberships.pause
                        )({ id: m.id });
                      })
                    }
                  >
                    {m.paused ? "Reanudar" : "Pausar"}
                  </Button>
                )
              }
            />
          ))}
          {items.data && !items.items.length && <Empty>Sin membresías.</Empty>}
          <More {...items.more} />
        </>
      )}
    </>
  );
}
export default function Academy() {
  const { page, can, fmt, role } = useView();
  const [modal, set] = useState(""),
    [selected, select] = useState({ id: "", name: "" });
  const close = () => set("");
  const action = useAction();
  const instructors = usePages(
    ["coaches"],
    (cursor) => rpc.instructors.list({ cursor, limit: 100 }),
    page === "instructores" || modal === "turnos",
  );
  const groups = usePages(
    ["groups"],
    (cursor) => rpc.groups.list({ cursor, limit: 100 }),
    page === "grupos" || modal === "turnos",
  );
  const ranks = usePages(
    ["ranks"],
    (cursor) => rpc.ranks.list({ cursor, limit: 100 }),
    page === "grados",
  );
  const contacts = usePages(
    ["contacts"],
    (cursor) => rpc.contacts.list({ cursor, sortBy: "name" }),
    page === "familia",
  );
  const schedules = usePages(
    ["schedules"],
    (cursor) => rpc.schedules.list({ cursor }),
    page === "turnos",
  );
  const badges = usePages(
    ["milestones"],
    (cursor) => rpc.milestones.list({ cursor }),
    page === "insignias",
  );
  const domains: Record<string, string> = {
    instructores: "instructors",
    grupos: "groups",
    grados: "ranks",
    familia: "contacts",
    turnos: "schedules",
    insignias: "milestones",
  };
  const query = (
    {
      instructores: instructors,
      grupos: groups,
      grados: ranks,
      familia: contacts,
      turnos: schedules,
      insignias: badges,
    } as Record<
      string,
      | typeof groups
      | typeof instructors
      | typeof ranks
      | typeof contacts
      | typeof schedules
      | typeof badges
    >
  )[page];
  return (
    <div className="reading">
      <Heading title={titles[page]}>
        {page !== "grados" &&
          can(domains[page] + ".create") &&
          role !== "coach" && (
            <Button variant="action" onClick={() => set(page)}>
              <Plus />
              Agregar
            </Button>
          )}
      </Heading>
      {query && (
        <State
          query={query}
          shape={
            page === "grados"
              ? "belt"
              : page === "instructores" || page === "familia"
                ? "people"
                : "rows"
          }
        />
      )}
      {page === "grupos" &&
        groups.items.map((g) => (
          <Row
            key={g.id}
            title={g.name}
            onClick={
              can("groups.getRoster")
                ? () => {
                    select(g);
                    set("roster");
                  }
                : undefined
            }
          />
        ))}
      {page === "instructores" &&
        instructors.items.map((r) => (
          <Row
            avatar={full(r)}
            key={r.studentId}
            title={full(r)}
            detail={r.studentId}
          />
        ))}
      {page === "familia" &&
        contacts.items.map((c) => (
          <Row key={c.id} title={c.name} detail={c.email} end={c.phone} />
        ))}
      {page === "grados" &&
        ranks.items.map((r) => (
          <div className="line" key={r.id}>
            <Button
              variant="plain"
              className="flex-1 text-left"
              disabled={!can("requirements.list")}
              onClick={() => {
                select(r);
                set("requirements");
              }}
            >
              <Belt name={r.name} />
            </Button>
          </div>
        ))}
      {page === "insignias" &&
        badges.items.map((r) => (
          <Row
            key={r.id}
            title={r.name}
            detail={r.repeatable ? "Repetible" : "Única"}
            end={
              r.metric === "manual" &&
              can("milestones.award") && (
                <Button
                  variant="outline"
                  onClick={() => {
                    select(r);
                    set("award");
                  }}
                >
                  Otorgar
                </Button>
              )
            }
          />
        ))}
      {page === "turnos" &&
        schedules.items.map((r) => (
          <Row
            key={r.id}
            title={
              [
                "",
                "Lunes",
                "Martes",
                "Miércoles",
                "Jueves",
                "Viernes",
                "Sábado",
                "Domingo",
              ][r.weekday] +
              " · " +
              Math.floor(r.startMinute / 60) +
              ":" +
              String(r.startMinute % 60).padStart(2, "0")
            }
            detail={fmt.date(r.startsOn) + " · " + r.durationMinutes + " min"}
            end={
              can("schedules.generate") && (
                <Button
                  variant="outline"
                  busy={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      await rpc.schedules.generate({ id: r.id });
                    }, "Clases generadas")
                  }
                >
                  Generar clases
                </Button>
              )
            }
          />
        ))}
      {page === "membresias" && <Memberships />}
      {query && (
        <>
          {query.data && !query.items.length && (
            <Empty>Aún no hay registros.</Empty>
          )}
          <More {...query.more} />
        </>
      )}
      {modal === "roster" && <GroupRoster {...selected} close={close} />}
      {modal === "requirements" && <Requirements {...selected} close={close} />}
      {modal === "instructores" && <StudentEditor instructor close={close} />}
      {modal === "grupos" && (
        <EditForm
          title="Nuevo grupo"
          fields={[name]}
          submit={(v) => rpc.groups.create({ name: v.name! })}
          close={close}
        />
      )}
      {modal === "familia" && (
        <EditForm
          title="Nuevo contacto"
          close={close}
          fields={[
            name,
            { name: "phone", type: "tel", label: "Teléfono" },
            { name: "email", type: "email", label: "Correo", optional: true },
          ]}
          submit={(v) =>
            rpc.contacts.create({
              name: v.name!,
              phone: v.phone!,
              email: v.email || undefined,
            })
          }
        />
      )}
      {modal === "turnos" && (
        <EditForm
          title="Horario semanal"
          close={close}
          fields={[
            {
              name: "group",
              label: "Grupo",
              source: groups,
              options: groups.items.map((g) => [g.id, g.name]),
            },
            {
              name: "coach",
              label: "Instructor",
              source: instructors,
              options: instructors.items.map((r) => [r.studentId, full(r)]),
            },
            {
              name: "weekday",
              label: "Día",
              options: [
                "Lunes",
                "Martes",
                "Miércoles",
                "Jueves",
                "Viernes",
                "Sábado",
                "Domingo",
              ].map((d, i) => [String(i + 1), d]),
            },
            { name: "time", type: "time", label: "Hora" },
            {
              name: "duration",
              label: "Duración en minutos",
              type: "number",
              initial: "60",
              min: 1,
            },
            {
              name: "start",
              type: "date",
              label: "Inicio",
              initial: fmt.today,
            },
            { name: "end", type: "date", label: "Fin", optional: true },
          ]}
          submit={(v) =>
            rpc.schedules.create({
              coachId: v.coach!,
              groupId: v.group!,
              weekday: Number(v.weekday),
              minute:
                Number(v.time!.slice(0, 2)) * 60 + Number(v.time!.slice(3)),
              duration: Number(v.duration),
              start: v.start!,
              end: v.end || undefined,
            })
          }
        />
      )}
      {modal === "award" && (
        <EditForm
          title={selected.name}
          close={close}
          fields={[
            studentField,
            { name: "periodEnd", type: "date", label: "Cierre del período" },
            reason,
          ]}
          submit={(v) =>
            rpc.milestones.award({
              milestoneId: selected.id,
              studentId: v.studentId!,
              periodEnd: v.periodEnd!,
              reason: v.reason!,
            })
          }
        />
      )}
      {modal === "insignias" && (
        <EditForm
          title="Nueva insignia"
          close={close}
          fields={[
            name,
            {
              name: "metric",
              label: "Criterio",
              options: [
                ["attendancePercent", "Asistencia (%)"],
                ["classes", "Clases"],
                ["minutes", "Minutos"],
                ["passedExams", "Exámenes aprobados"],
                ["level", "Nivel"],
                ["repetitions", "Repeticiones"],
                ["manual", "Manual"],
              ],
            },
            {
              name: "requirementId",
              label: "ID de requisito",
              showFor: { name: "metric", values: ["level", "repetitions"] },
              optional: true,
            },
            { name: "target", label: "Meta", type: "number", min: 1 },
            {
              name: "window",
              label: "Período",
              options: [
                ["cycles", "Ciclos"],
                ["days", "Días"],
                ["months", "Meses"],
              ],
            },
            { name: "length", type: "number", label: "Duración", min: 1 },
            {
              name: "startsOn",
              label: "Desde",
              type: "date",
              initial: fmt.today,
            },
            {
              name: "repeat",
              label: "Frecuencia",
              options: [
                ["1", "Cada período"],
                ["0", "Una vez"],
              ],
            },
          ]}
          submit={(v) =>
            rpc.milestones.create({
              name: v.name!,
              metric: v.metric as Input<typeof rpc.milestones.create>["metric"],
              requirementId: ["level", "repetitions"].includes(v.metric!)
                ? v.requirementId
                : undefined,
              target: Number(v.target),
              window: v.window as "cycles" | "days" | "months",
              length: Number(v.length),
              startsOn: v.startsOn!,
              repeatable: v.repeat === "1",
            })
          }
        />
      )}
    </div>
  );
}
