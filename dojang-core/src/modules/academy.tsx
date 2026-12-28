import { RequirementGroups } from "./shinsa";
import { medals } from "../lib/shinsa";
import { StudentName } from "./student-name";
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
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { belts, rankCode, type RankCode } from "../ranks";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { Check, X, Plus, Search, ChevronRight } from "lucide-react";
import { rpc, type Student } from "../client/client";
import { useView, titles } from "../lib/navigation";
import { full } from "../lib/format";
import {
  Row,
  Avatar,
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
  const { can } = useView();
  const bulk = can("enrollment.createBulk");
  const [rank, setRank] = useState<RankCode | "">("");
  const [chosen, choose] = useState<Student[]>([]);
  const [review, setReview] = useState(false);
  const action = useAction();
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);
  const matches = usePages(
    ["enroll", id, term, rank],
    (cursor) =>
      rpc.students.list({
        search: term || undefined,
        sortBy: "name",
        excludeGroupId: id,
        rankId: rank || undefined,
        cursor,
      }),
    !review,
  );
  const count = chosen.length;
  const limit = bulk ? 50 : 1;
  function toggle(student: Student, selected: boolean) {
    if (selected) {
      choose(chosen.filter((s) => s.studentId !== student.studentId));
      if (count === 1) setReview(false);
    } else if (count < limit) choose([...chosen, student]);
  }
  async function enroll() {
    if (!count || action.busy) return;
    const ok = await action.run(
      async () => {
        if (count === 1)
          await rpc.enrollment.create({
            studentId: chosen[0]!.studentId,
            groupId: id,
          });
        else
          await rpc.enrollment.createBulk({
            groupId: id,
            studentIds: chosen.map((s) => s.studentId),
          });
      },
      count === 1
        ? "Alumno inscrito en " + name
        : count + " alumnos inscritos en " + name,
    );
    if (ok) close();
  }
  return (
    <Modal
      title={(review ? "Confirmar · " : "Inscribir · ") + name}
      close={close}
      busy={action.busy}
      dirty={count > 0}
    >
      {review ? (
        <p>
          La inscripción en <strong>{name}</strong> no cambia los demás grupos.
        </p>
      ) : (
        <div className="grid gap-2">
          <Input
            type="search"
            aria-label="Buscar alumno"
            placeholder="Nombre, apellido o código JDK"
            maxLength={200}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {can("ranks.get") && (
            <NativeSelect
              aria-label="Filtrar por grado"
              value={rank}
              onChange={(e) =>
                setRank(e.target.value ? rankCode.parse(e.target.value) : "")
              }
            >
              <NativeSelectOption value="">Todos los grados</NativeSelectOption>
              {belts.map((b) => (
                <NativeSelectOption key={b.code} value={b.code}>
                  {b.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </div>
      )}
      <div
        className="enrollment-list"
        key={review ? "review" : term + ":" + rank}
      >
        {!review && <State query={matches} shape="people" />}
        {(review ? chosen : matches.items).map((student) => {
          const selected = chosen.some(
            (s) => s.studentId === student.studentId,
          );
          return (
            <Button
              key={student.studentId}
              type="button"
              variant="plain"
              className="line enrollment-choice"
              aria-label={
                (review ? "Quitar " : "") +
                full(student) +
                " · " +
                student.studentId
              }
              aria-pressed={review ? undefined : selected}
              disabled={action.busy || (!selected && count >= limit)}
              onClick={() => toggle(student, selected)}
            >
              <Avatar name={full(student)} image={student.photoUrl} />
              <span className="min-w-0 flex-1">
                <strong>{full(student)}</strong>
                <small className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{student.studentId}</span>
                  {student.rankName && <Belt name={student.rankName} />}
                </small>
                {student.groupNames && <small>{student.groupNames}</small>}
              </span>
              {review ? (
                <X size={18} aria-hidden />
              ) : (
                <span className="enrollment-mark" aria-hidden>
                  {selected && <Check size={15} />}
                </span>
              )}
            </Button>
          );
        })}
        {!review && matches.data && !matches.items.length && (
          <Empty>
            {term || rank
              ? "No hay coincidencias disponibles."
              : "No hay alumnos pendientes de inscripción."}
          </Empty>
        )}
        {!review && <More {...matches.more} />}
      </div>
      <div className="form-actions">
        {review ? (
          <Button
            variant="ghost"
            disabled={action.busy}
            onClick={() => setReview(false)}
          >
            Volver
          </Button>
        ) : (
          <span className="mr-auto text-sm text-muted-foreground" role="status">
            {count} de {limit}
          </span>
        )}
        {review ? (
          <Button busy={action.busy} onClick={() => void enroll()}>
            Inscribir {count === 1 ? "1 alumno" : count + " alumnos"}
          </Button>
        ) : (
          <Button disabled={!count} onClick={() => setReview(true)}>
            Revisar selección
          </Button>
        )}
      </div>
    </Modal>
  );
}
function GroupRoster(props: {
  id: string;
  name: string;
  revision: number;
  close: () => void;
}) {
  const { can, go } = useView();
  const roster = usePages(["group", props.id], (cursor) =>
    rpc.groups.getRoster({ groupId: props.id, cursor }),
  );
  const [edit, setEdit] = useState(false);
  const [add, start] = useState(false);
  const action = useAction();
  if (edit)
    return (
      <EditForm
        title="Editar nombre del grupo"
        fields={[{ ...name, initial: props.name }]}
        close={() => setEdit(false)}
        submit={async (v) => {
          await rpc.groups.update({
            id: props.id,
            revision: props.revision,
            name: v.name!,
          });
          props.close();
        }}
      />
    );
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
      {can("groups.update") && (
        <Button variant="outline" onClick={() => setEdit(true)}>
          Editar nombre del grupo
        </Button>
      )}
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
                <StudentName student={r} />
              </Button>
            ) : (
              <StudentName student={r} />
            )
          }
          detail={r.studentId}
          end={
            can("enrollment.remove") && (
              <ConfirmButton
                title={
                  <StudentName
                    student={r}
                    prefix="¿Retirar a "
                    suffix=" del grupo?"
                  />
                }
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
      <p>
        Shinsa · 4 meses completos y 80 % de asistencia. No se cuentan las
        ausencias justificadas.
      </p>
      <State query={items} />
      {
        <RequirementGroups
          items={items.items}
          render={(r) => (
            <Row
              key={r.id}
              title={r.name}
              detail={r.id}
              end={
                r.name === medals
                  ? "10 medallas"
                  : r.unit === "level" && r.levelNeeded <= 10
                    ? r.levelNeeded + " / 10"
                    : r.levelNeeded + " " + r.unit
              }
            />
          )}
        />
      }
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
    [selected, select] = useState<{
      id: string;
      name: string;
      revision?: number;
    }>({ id: "", name: "" });
  const [editingSchedule, editSchedule] = useState<{
    id: string;
    name: string | null;
    groupName?: string | null;
  }>();
  const close = () => set("");
  const [lookup, setLookup] = useState({ page, text: "" });
  const [debounced, commitLookup] = useState(lookup);
  useEffect(() => {
    const timer = setTimeout(() => commitLookup(lookup), 220);
    return () => clearTimeout(timer);
  }, [lookup]);
  const term = debounced.page === page ? debounced.text.trim() : "";
  const groupTerm = page === "grupos" ? term : "";
  const groups = usePages(
    groupTerm ? ["groups", groupTerm] : ["groups"],
    (cursor) =>
      rpc.groups.list({ cursor, limit: 100, search: groupTerm || undefined }),
    page === "grupos" || modal === "turnos",
  );
  const ranks = usePages(
    ["ranks"],
    (cursor) => rpc.ranks.list({ cursor, limit: 100 }),
    page === "grados",
  );
  const contacts = usePages(
    term ? ["contacts", term] : ["contacts"],
    (cursor) =>
      rpc.contacts.list({ cursor, sortBy: "name", search: term || undefined }),
    page === "familia",
  );
  const schedules = usePages(
    term ? ["schedules", term] : ["schedules"],
    (cursor) => rpc.schedules.list({ cursor, search: term || undefined }),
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
        page === "grupos" || page === "familia" || page === "turnos"
          ? "directory"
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
      {(page === "grupos" || page === "familia" || page === "turnos") && (
        <div className="index-panel">
          <div className="index-controls">
            <div className="toolbar">
              <Label className="search">
                <Search size={20} />
                <Input
                  type="search"
                  maxLength={200}
                  aria-label={
                    page === "turnos"
                      ? "Buscar horario"
                      : page === "grupos"
                        ? "Buscar grupo"
                        : "Buscar responsable"
                  }
                  placeholder={
                    page !== "familia"
                      ? page === "turnos"
                        ? "Nombre del horario o grupo"
                        : "Nombre del grupo"
                      : "Nombre, teléfono o correo"
                  }
                  value={lookup.page === page ? lookup.text : ""}
                  onChange={(e) => setLookup({ page, text: e.target.value })}
                />
              </Label>
            </div>
          </div>
        </div>
      )}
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
              <TableHead scope="col">Grupo</TableHead>
              {can("groups.getRoster") && (
                <TableHead scope="col">Alumnos</TableHead>
              )}
              {can("schedules.list") && (
                <TableHead scope="col">Horarios</TableHead>
              )}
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
                        className="student-link"
                      >
                        <span>{g.name}</span>
                      </Button>
                    ) : (
                      g.name
                    )}
                  </TableCell>
                  {can("groups.getRoster") && (
                    <TableCell className="row-summary">
                      {g.studentCount}{" "}
                      <span className="md:hidden">
                        {g.studentCount === 1 ? "alumno" : "alumnos"}
                      </span>
                    </TableCell>
                  )}
                  {can("schedules.list") && (
                    <TableCell>
                      <div className="group-cell">
                        <div>
                          {g.slots?.length
                            ? g.slots.map((s, index) => (
                                <div key={index}>
                                  {s.days
                                    .map((d) => weekdays[d - 1]!.slice(0, 3))
                                    .join(", ")}{" "}
                                  <span className="whitespace-nowrap tabular-nums">
                                    {clock(s.minute)}–
                                    {clock(s.minute + s.duration)}
                                  </span>
                                </div>
                              ))
                            : "Sin horario"}
                        </div>
                        {open && <ChevronRight size={16} aria-hidden />}
                      </div>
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
                  <div className="table-person">
                    <Avatar name={c.name} />
                    <span>{c.name}</span>
                  </div>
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
      {page === "turnos" && schedules.items.length > 0 && (
        <Table className="schedule-list" aria-label="Horarios">
          <TableHeader>
            <TableRow>
              {["Horario y grupo", "Días", "Hora", "Duración", "Vigencia"].map(
                (h) => (
                  <TableHead key={h} scope="col">
                    {h}
                  </TableHead>
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {schedules.items.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <div className="table-person">
                    <div className="min-w-0 wrap-anywhere">
                      <strong>{r.name || r.groupName || "Horario"}</strong>
                      {r.name && r.groupName && (
                        <small className="block">{r.groupName}</small>
                      )}
                      {can("schedules.update") && (
                        <Button
                          variant="link"
                          aria-label={
                            "Editar nombre del horario " +
                            (r.name || r.groupName || "")
                          }
                          onClick={() => editSchedule(r)}
                        >
                          Editar nombre
                        </Button>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {r.weekdays
                    .map((d) => weekdays[d - 1]!.slice(0, 3))
                    .join(", ")}
                </TableCell>
                <TableCell>
                  {clock(r.startMinute)}–
                  {clock(r.startMinute + r.durationMinutes)}
                </TableCell>
                <TableCell>{r.durationMinutes} min</TableCell>
                <TableCell>
                  {r.endsOn
                    ? fmt.date(r.startsOn) + " – " + fmt.date(r.endsOn)
                    : "Desde " + fmt.date(r.startsOn)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {query && (
        <>
          {query.data &&
            !query.items.length &&
            (term ? (
              <Empty>No se encontraron resultados.</Empty>
            ) : (
              <Empty hint={emptyText[page]}>Aún no hay registros.</Empty>
            ))}
          <More {...query.more} />
        </>
      )}
      {modal === "roster" && selected.revision !== undefined && (
        <GroupRoster {...selected} revision={selected.revision} close={close} />
      )}
      {editingSchedule && (
        <EditForm
          title="Editar nombre del horario"
          fields={[
            {
              name: "name",
              label: "Nombre del horario",
              initial: editingSchedule.name ?? "",
              optional: true,
              placeholder: editingSchedule.groupName || "Nombre del grupo",
            },
          ]}
          close={() => editSchedule(undefined)}
          submit={(v) =>
            rpc.schedules.update({
              id: editingSchedule.id,
              previousName: editingSchedule.name,
              name: v.name?.trim() || null,
            })
          }
        />
      )}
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
              name: "name",
              label: "Nombre del horario",
              optional: true,
              placeholder: "Usar el nombre del grupo",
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
              name: v.name?.trim() || undefined,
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
