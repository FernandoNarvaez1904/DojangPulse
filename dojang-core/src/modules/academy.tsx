import {
  Table,
  TableHead,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
} from "../components/ui/table";
function clock(minute: number) {
  return [Math.floor(minute / 60) % 24, minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
import { Belt } from "../components/ui/belt";
import { rankCode } from "../ranks";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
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

const weekdays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const name: Field = { name: "name", label: "Nombre" };
export const studentField: Field = {
  name: "studentId",
  label: "Código del alumno",
  placeholder: "JDK-XXXXXXXX",
};
type Input<F extends (...args: never[]) => unknown> = Parameters<F>[0];
function GroupEnrollment({
  id,
  name,
  close,
}: {
  id: string;
  name: string;
  close: () => void;
}) {
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const action = useAction();
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);
  const matches = usePages(["enroll", id, term], (cursor) =>
    rpc.students.list({
      search: term || undefined,
      sortBy: "name",
      excludeGroupId: id,
      cursor,
    }),
  );
  return (
    <Modal title={"Inscribir · " + name} close={close} busy={action.busy}>
      <Input
        type="search"
        aria-label="Buscar alumno"
        placeholder="Nombre, apellido o código JDK"
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {term === text.trim() && (
        <>
          <State query={matches} shape="people" />
          {matches.items.map((student) => (
            <Row
              key={student.studentId}
              title={full(student)}
              detail={student.studentId}
              end={
                <ConfirmButton
                  title={"¿Inscribir a " + full(student) + " en " + name + "?"}
                  description={student.studentId}
                  action="Inscribir"
                  disabled={action.busy}
                  onConfirm={() => {
                    void action
                      .run(async () => {
                        await rpc.enrollment.create({
                          groupId: id,
                          studentId: student.studentId,
                        });
                      }, "Alumno inscrito")
                      .then((ok) => {
                        if (ok) close();
                      });
                  }}
                >
                  Inscribir
                </ConfirmButton>
              }
            />
          ))}
          {matches.data && !matches.items.length && (
            <Empty>
              {term
                ? "No hay coincidencias disponibles."
                : "No hay alumnos pendientes de inscripción."}
            </Empty>
          )}
          <More {...matches.more} />
        </>
      )}
    </Modal>
  );
}
function GroupRoster(props: { id: string; name: string; close: () => void }) {
  const { can, go } = useView();
  const roster = usePages(["group", props.id], (cursor) =>
    rpc.groups.getRoster({ groupId: props.id, cursor }),
  );
  const [add, start] = useState(false);
  const action = useAction();
  if (add && can("students.list"))
    return (
      <GroupEnrollment
        id={props.id}
        name={props.name}
        close={() => start(false)}
      />
    );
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
            can("students.get") ? (
              <Button
                variant="link"
                onClick={() => go("expediente", r.studentId)}
              >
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
export default function Academy() {
  const { page, can, fmt } = useView();
  const [modal, set] = useState(""),
    [selected, select] = useState({ id: "", name: "" });
  const close = () => set("");
  const action = useAction();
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
  const emptyText: Record<string, string> = {
    grupos: "Los grupos reúnen a los alumnos que entrenan juntos.",
    grados: "Aquí aparecerán los requisitos de cada grado.",
    familia: "Aquí aparecerán los responsables de los alumnos.",
    turnos: "Los horarios definen cuándo entrena cada grupo.",
    insignias: "Las insignias reconocen los logros de tus alumnos.",
  };
  const domains: Record<string, string> = {
    grupos: "groups",
    grados: "ranks",
    familia: "contacts",
    turnos: "schedules",
    insignias: "milestones",
  };
  const query = (
    {
      grupos: groups,
      grados: ranks,
      familia: contacts,
      turnos: schedules,
      insignias: badges,
    } as Record<
      string,
      | typeof groups
      | typeof ranks
      | typeof contacts
      | typeof schedules
      | typeof badges
    >
  )[page];
  return (
    <div
      className={
        page === "grupos" || page === "familia"
          ? "academy-directory"
          : "reading"
      }
    >
      <Heading title={titles[page]}>
        {page !== "grados" && can(domains[page] + ".create") && (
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
            page === "grados" ? "belt" : page === "familia" ? "people" : "rows"
          }
        />
      )}
      {page === "grupos" && groups.items.length > 0 && (
        <Table aria-label="Grupos" className="group-list">
          <TableHeader>
            <TableRow>
              <TableHead>Grupo</TableHead>
              {can("groups.getRoster") && <TableHead>Alumnos</TableHead>}
              {can("schedules.list") && <TableHead>Horarios</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.items.map((g) => {
              const open = can("groups.getRoster")
                ? () => {
                    select(g);
                    set("roster");
                  }
                : undefined;
              return (
                <TableRow
                  key={g.id}
                  onClick={open}
                  className={open ? "cursor-pointer" : undefined}
                >
                  <TableCell>
                    {open ? (
                      <Button
                        variant="plain"
                        type="button"
                        className="text-left font-semibold cursor-pointer"
                      >
                        {g.name}
                      </Button>
                    ) : (
                      g.name
                    )}
                  </TableCell>
                  {can("groups.getRoster") && (
                    <TableCell>{g.studentCount}</TableCell>
                  )}
                  {can("schedules.list") && (
                    <TableCell>
                      {g.slots?.length
                        ? g.slots.map((s, index) => (
                            <div key={index}>
                              {s.days
                                .map((d) => weekdays[d - 1]!.slice(0, 3))
                                .join(", ")}{" "}
                              <span className="whitespace-nowrap tabular-nums">
                                {clock(s.minute)}–{clock(s.minute + s.duration)}
                              </span>
                            </div>
                          ))
                        : "Sin horario"}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {page === "familia" && contacts.items.length > 0 && (
        <Table className="contact-list" aria-label="Responsables">
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Responsable</TableHead>
              <TableHead scope="col">Teléfono</TableHead>
              <TableHead scope="col">Correo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts.items.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <strong>{c.name}</strong>
                </TableCell>
                <TableCell>
                  {c.phone ? (
                    <a href={"tel:" + c.phone.replace(/[^+0-9]/g, "")}>
                      {c.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  {c.email ? <a href={"mailto:" + c.email}>{c.email}</a> : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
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
            title={[
              r.groupName,
              r.weekdays
                .map((day) => weekdays[day - 1]!.slice(0, 3))
                .join(", "),
            ]
              .filter(Boolean)
              .join(" · ")}
            detail={
              String(Math.floor(r.startMinute / 60)).padStart(2, "0") +
              ":" +
              String(r.startMinute % 60).padStart(2, "0") +
              " · " +
              r.durationMinutes +
              " min · " +
              fmt.date(r.startsOn) +
              (r.endsOn ? " – " + fmt.date(r.endsOn) : "")
            }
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
      {query && (
        <>
          {query.data && !query.items.length && (
            <Empty hint={emptyText[page]}>Aún no hay registros.</Empty>
          )}
          <More {...query.more} />
        </>
      )}
      {modal === "roster" && <GroupRoster {...selected} close={close} />}
      {modal === "requirements" && <Requirements {...selected} close={close} />}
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
              name: "weekdays",
              label: "Días de la semana",
              multiple: true,
              options: weekdays.map((d, i) => [String(i + 1), d]),
            },
            { name: "time", type: "time", label: "Hora" },
            {
              name: "duration",
              label: "Duración en minutos",
              max: 1440,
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
              groupId: v.group!,
              weekdays: v.weekdays!.split(",").map(Number),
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
