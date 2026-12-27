import { medicalRecord } from "../client/client";
import { Belt } from "../components/ui/belt";
import { rankCode } from "../ranks";
import { ConfirmButton, Confirmation } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import { Loading } from "../components/ui/loading";
import { useRef, useEffect, useState, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  IdCard,
  Plus,
  Search,
  SlidersHorizontal,
  Wallet,
  X,
} from "lucide-react";
import { api, rpc, UserError } from "../client/client";
import { usePages } from "../client/pages";
import { useView } from "../lib/navigation";
import { full, toMinor } from "../lib/format";
import {
  Row,
  State,
  Empty,
  More,
  Heading,
  Avatar,
  Modal,
  useAction,
} from "../components/ui/common";
import { EditForm, type Field } from "../components/ui/form";
import StudentCard from "./student-card";
const Table = lazy(() => import("./student-table"));
type Profile = Awaited<ReturnType<typeof rpc.students.get>>;
type EditorProps = {
  profile?: Profile;
  instructor?: boolean;
  close: () => void;
};
function membershipFields(currency: string, today: string): Field[] {
  return [
    { name: "plan", label: "Plan de membresía" },
    { name: "fee", type: "money", label: "Mensualidad en " + currency },
    {
      name: "start",
      type: "date",
      label: "Inicio de membresía",
      initial: today,
    },
    { name: "end", type: "date", label: "Fin de membresía", optional: true },
  ];
}
export function StudentEditor(props: EditorProps) {
  const { go, school, fmt } = useView();
  const created = useRef<string | null>(null);
  const p = props.profile;
  const ranks = useQuery({
    ...api.ranks.list.queryOptions({ input: { limit: 100 } }),
    enabled: !p,
  });
  const fields: Field[] = [
    { name: "firstName", label: "Nombres" },
    { name: "lastName", label: "Apellidos" },
    { name: "birthDate", label: "Fecha de nacimiento", type: "date" },
    { name: "email", label: "Correo", type: "email", optional: true },
    { name: "phone", label: "Teléfono", type: "tel", optional: true },
    { name: "address", label: "Dirección", optional: true },
  ];
  return (
    <EditForm
      title={
        p
          ? "Editar alumno"
          : props.instructor
            ? "Nuevo instructor"
            : "Nuevo alumno"
      }
      close={() =>
        created.current ? go("expediente", created.current) : props.close()
      }
      fields={[
        ...fields.map((f) => ({
          ...f,
          initial: String(p?.[f.name as keyof Profile] ?? ""),
        })),
        ...(!p
          ? [
              {
                name: "rankId",
                label: "Grado",
                source: ranks,
                options:
                  ranks.data?.items.map(
                    (r) => [r.id, r.name] as [string, string],
                  ) ?? [],
              },
            ]
          : []),
        ...(!p && !props.instructor
          ? membershipFields(school.currency, fmt.today)
          : []),
      ]}
      submit={async (v) => {
        const info = {
          firstName: v.firstName!,
          lastName: v.lastName!,
          birthDate: v.birthDate!,
          email: v.email || undefined,
          phone: v.phone || undefined,
          address: v.address || undefined,
        };
        if (p)
          await rpc.students.update({
            ...info,
            revision: p.revision,
            studentId: p.studentId,
            height: p.height ?? undefined,
            weight: p.weight ?? undefined,
          });
        else if (props.instructor)
          await rpc.instructors.create({
            ...info,
            rankId: rankCode.parse(v.rankId),
          });
        else {
          const result = await rpc.students.create({
            membership: {
              plan: v.plan!,
              fee: toMinor(v.fee!, school.precision),
              start: v.start!,
              end: v.end || undefined,
            },
            ...info,
            rankId: rankCode.parse(v.rankId),
          });
          created.current = result.studentId;
        }
      }}
    ></EditForm>
  );
}
function Medical(props: { studentId: string; close: () => void }) {
  const { can } = useView(),
    input = { studentId: props.studentId };
  const q = useQuery({
    queryKey: ["medical-record", input.studentId],
    queryFn: () => medicalRecord(rpc, input),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const absent = q.data === null;
  if (!q.data && !absent)
    return (
      <Modal title="Ficha médica" close={props.close}>
        <State
          query={q}
          shape={can("medical.update") ? "fields" : "rows"}
          count={3}
        />
      </Modal>
    );
  if (!can("medical.update"))
    return (
      <Modal title="Ficha médica" close={props.close}>
        <Row title="Alergias" detail={q.data?.allergies ?? "—"} />
        <Row title="Condiciones" detail={q.data?.conditions ?? "—"} />
        <Row title="Indicaciones" detail={q.data?.instructions ?? "—"} />
      </Modal>
    );
  return (
    <EditForm
      title="Ficha médica"
      close={props.close}
      fields={[
        {
          name: "allergies",
          label: "Alergias",
          initial: q.data?.allergies ?? "",
          optional: true,
        },
        {
          name: "conditions",
          label: "Condiciones",
          initial: q.data?.conditions ?? "",
          optional: true,
        },
        {
          name: "instructions",
          label: "Indicaciones",
          initial: q.data?.instructions ?? "",
          optional: true,
        },
      ]}
      submit={(v) =>
        rpc.medical.update({
          ...input,
          allergies: v.allergies || null,
          conditions: v.conditions || null,
          instructions: v.instructions || null,
        })
      }
    />
  );
}
function Details(props: { studentId: string; close: () => void }) {
  const { can, fmt, go, school, online, page } = useView(),
    { studentId } = props,
    action = useAction();
  const [panel, set] = useState(""),
    expanded = page === "expediente",
    input = { studentId };
  const close = () => set("");
  const profile = useQuery({
    ...api.students.getProfile.queryOptions({ input }),
    enabled: can("students.getProfile"),
  });
  const medical = useQuery({
    queryKey: ["medical-record", input.studentId],
    queryFn: () => medicalRecord(rpc, input),
    enabled: expanded && can("medical.get"),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const missing = medical.data === null;
  const basic = useQuery({
    ...api.students.get.queryOptions({ input }),
    enabled: !can("students.getProfile") && can("students.get"),
  });
  const balance = useQuery({
    ...api.billing.getStudentBalance.queryOptions({ input }),
    enabled: can("billing.getStudentBalance"),
    staleTime: 15000,
  });
  const groups = useQuery({
    ...api.groups.list.queryOptions({ input: { limit: 100 } }),
    enabled: panel === "group",
  });
  const contacts = useQuery({
    ...api.contacts.list.queryOptions({ input: { limit: 100 } }),
    enabled: panel === "guardian",
  });
  const [member, select] = useState("");
  const p = profile.data ?? basic.data;
  if (!p)
    return (
      <>
        {expanded ? (
          <Heading title="Expediente" back={props.close} />
        ) : (
          <Button variant="outline" onClick={props.close}>
            Volver
          </Button>
        )}
        <State
          shape={expanded ? "record" : "summary"}
          query={can("students.getProfile") ? profile : basic}
        />
      </>
    );
  async function photo(file?: File) {
    if (file && (file.type !== "image/jpeg" || file.size > 2000000))
      throw new UserError("Usa una foto JPEG de hasta 2 MB.");
    const res = await fetch("/files/photo/" + studentId, {
      method: file ? "PUT" : "DELETE",
      body: file,
    });
    if (!res.ok) throw new UserError("No se pudo actualizar la foto.");
  }
  return (
    <section className={expanded ? "student-file" : "detail"}>
      {expanded ? (
        <Heading title="Expediente" back={props.close} />
      ) : (
        <div className="spread">
          <h2>Vista rápida</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Cerrar ficha"
            onClick={props.close}
          >
            <X />
          </Button>
        </div>
      )}
      <div className={expanded ? "file-summary" : ""}>
        <div className="record-name">
          <Avatar name={full(p)} />
          <div>
            <h2>{full(p)}</h2>
            <code>{studentId}</code>
          </div>
        </div>
        {profile.data && (
          <>
            <Row title="Grado" end={<Belt name={profile.data.rankName} />} />
            <Row
              title="Grupo"
              end={
                profile.data.groups.map((g) => g.name).join(", ") || "Sin grupo"
              }
            />
            {!expanded && (
              <Row
                title="Responsable"
                end={
                  profile.data.guardians
                    .filter((g) => g.guardian)
                    .map((g) => g.name)
                    .join(", ") || "—"
                }
              />
            )}
          </>
        )}
        {can("billing.getStudentBalance") && (
          <State query={balance} shape="balance" />
        )}
        {balance.data?.items.map((m) => (
          <Row
            key={m.currency}
            title="Saldo pendiente"
            end={<b>{fmt.money(m.outstanding, m.currency)}</b>}
          />
        ))}
        <div className="stack mt-5">
          {!expanded && (
            <Button
              variant="default"
              onClick={() => go("expediente", studentId)}
            >
              Abrir expediente
              <ArrowRight size={18} />
            </Button>
          )}
          {can("identification.getStudentCard") && (
            <Button variant="link" onClick={() => set("card")}>
              <IdCard />
              Ver carné
            </Button>
          )}
          {can("billing.getStatement") && can("fees.getOutstanding") && (
            <Button variant="link" onClick={() => go("cobros", studentId)}>
              <Wallet />
              {can("payments.record") ? "Registrar pago" : "Estado de cuenta"}
            </Button>
          )}
        </div>
      </div>
      {expanded && (
        <div className="file-grid">
          <section>
            <h2>Datos personales</h2>
            <Row title="Nacimiento" end={fmt.date(p.birthDate)} />
            <Row title="Correo" end={p.email || "—"} />
            <Row title="Teléfono" end={p.phone || "—"} />
            <Row title="Dirección" end={p.address || "—"} />
            {p.height != null && (
              <Row title="Estatura" end={p.height + " cm"} />
            )}
            {p.weight != null && <Row title="Peso" end={p.weight + " kg"} />}
            {can("students.update") && (
              <div className="tools">
                <Button variant="outline" onClick={() => set("edit")}>
                  Editar
                </Button>
                <Button variant="outline" onClick={() => set("photo")}>
                  Foto
                </Button>
              </div>
            )}
          </section>
          <section className="file-emergency">
            <h2>Emergencias</h2>
            {profile.data &&
              !profile.data.guardians.some((g) => g.emergency) && (
                <p>Sin contacto de emergencia registrado.</p>
              )}
            {profile.data?.guardians
              .filter((g) => g.emergency)
              .map((g) => (
                <Row
                  key={g.id}
                  title={g.name}
                  detail={g.relationship}
                  end={
                    g.phone ? (
                      <a
                        className="text-primary font-semibold"
                        href={"tel:" + g.phone.replace(/[^+0-9]/g, "")}
                      >
                        {g.phone}
                      </a>
                    ) : (
                      "Sin teléfono"
                    )
                  }
                />
              ))}
            {can("medical.get") && (
              <>
                <h2>Ficha médica</h2>
                {missing ? (
                  <p>Sin ficha registrada.</p>
                ) : (
                  <State query={medical} shape="rows" count={3} />
                )}
                {medical.data && (
                  <>
                    <Row
                      title="Alergias"
                      detail={medical.data.allergies || "Sin datos"}
                    />
                    <Row
                      title="Condiciones"
                      detail={medical.data.conditions || "Sin datos"}
                    />
                    <Row
                      title="Indicaciones"
                      detail={medical.data.instructions || "Sin datos"}
                    />
                  </>
                )}
                {can("medical.update") && (
                  <Button variant="outline" onClick={() => set("medical")}>
                    {missing ? "Crear ficha médica" : "Editar ficha médica"}
                  </Button>
                )}
              </>
            )}
          </section>
          <section>
            <h2>Grupos y responsables</h2>
            {can("enrollment.create") && can("groups.list") && (
              <Row title="Inscribir en un grupo" onClick={() => set("group")} />
            )}
            {can("guardians.link") && can("contacts.list") && (
              <Row
                title="Vincular responsable"
                onClick={() => set("guardian")}
              />
            )}
            {profile.data?.guardians.map((g) => (
              <Row
                key={g.id}
                title={g.name}
                detail={g.relationship + " · " + (g.phone || "")}
                end={
                  g.guardian &&
                  can("accounts.invite") && (
                    <Button
                      variant="outline"
                      onClick={() => set("invite:" + g.id)}
                    >
                      Invitar
                    </Button>
                  )
                }
              />
            ))}
            {can("accounts.invite") && (
              <Row
                title="Invitar al estudiante"
                onClick={() => set("invite")}
              />
            )}
          </section>
          <section>
            <h2>Membresías</h2>
            {profile.data?.memberships.map((m) => (
              <Row
                key={m.id}
                title={m.plan}
                detail={
                  fmt.money(m.monthlyFeeMinor, m.currency) +
                  " · " +
                  fmt.date(m.startsOn) +
                  (m.endsOn ? " – " + fmt.date(m.endsOn) : "") +
                  (m.paused ? " · Pausada" : "")
                }
                end={
                  can("fees.generate") && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        select(m.id);
                        set("fee");
                      }}
                    >
                      Generar cuota
                    </Button>
                  )
                }
              />
            ))}
            {can("memberships.create") && (
              <Row title="Nueva membresía" onClick={() => set("member")} />
            )}
          </section>
          {can("students.archive") && (
            <ConfirmButton
              title={"¿Archivar a " + full(p) + "?"}
              action="Archivar"
              busy={action.busy}
              destructive
              variant="outline"
              disabled={!online}
              onConfirm={async () => {
                if (
                  await action.run(async () => {
                    await rpc.students.archive(input);
                  })
                )
                  props.close();
              }}
            >
              Archivar alumno
            </ConfirmButton>
          )}
        </div>
      )}
      {panel === "edit" && <StudentEditor profile={p} close={close} />}
      {panel === "medical" && <Medical studentId={studentId} close={close} />}
      {panel === "photo" && (
        <Modal title="Foto del alumno" close={close} busy={action.busy}>
          <Label>
            JPEG · Hasta 2 MB
            <Input
              type="file"
              accept="image/jpeg"
              disabled={action.busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file && (await action.run(() => photo(file)))) close();
              }}
            />
          </Label>
          <ConfirmButton
            title="¿Eliminar la foto?"
            action="Eliminar"
            disabled={!online || action.busy}
            destructive
            variant="outline"
            onConfirm={async () => {
              if (await action.run(() => photo())) close();
            }}
          >
            Eliminar foto
          </ConfirmButton>
        </Modal>
      )}
      {panel === "card" && (
        <Modal title="Carné de estudiante" close={close}>
          <StudentCard studentId={studentId} />
        </Modal>
      )}
      {panel === "group" && (
        <EditForm
          title="Inscribir"
          fields={[
            {
              name: "groupId",
              label: "Grupo",
              source: groups,
              options: groups.data?.items.map((g) => [g.id, g.name]) ?? [],
            },
          ]}
          close={close}
          submit={(v) =>
            rpc.enrollment.create({ ...input, groupId: v.groupId! })
          }
        ></EditForm>
      )}
      {panel === "guardian" && (
        <EditForm
          title="Vincular responsable"
          fields={[
            {
              name: "contactId",
              label: "Contacto",
              source: contacts,
              options: contacts.data?.items.map((g) => [g.id, g.name]) ?? [],
            },
            { name: "relationship", label: "Parentesco" },
            {
              name: "emergency",
              label: "Contacto de emergencia",
              options: [
                ["1", "Sí"],
                ["0", "No"],
              ],
            },
          ]}
          close={close}
          submit={(v) =>
            rpc.guardians.link({
              ...input,
              contactId: v.contactId!,
              relationship: v.relationship!,
              emergency: v.emergency === "1",
              guardian: true,
            })
          }
        ></EditForm>
      )}
      {panel.startsWith("invite") && (
        <EditForm
          title="Invitación privada"
          fields={[
            {
              name: "email",
              label: "Correo verificado",
              type: "email",
              initial:
                panel === "invite"
                  ? (p.email ?? "")
                  : (profile.data?.guardians.find(
                      (g) => g.id === panel.split(":")[1],
                    )?.email ?? ""),
            },
            {
              name: "verified",
              label: "Identidad y relación comprobadas",
              options: [["yes", "Confirmo que verifiqué el acceso"]],
            },
          ]}
          close={close}
          button="Enviar invitación"
          submit={(v) =>
            rpc.accounts.invite({
              ...input,
              email: v.email!,
              role: panel === "invite" ? "student" : "guardian",
              contactId: panel.split(":")[1],
              verified: true,
            })
          }
        />
      )}
      {panel === "member" && (
        <EditForm
          title="Nueva membresía"
          close={close}
          fields={membershipFields(school.currency, fmt.today)}
          submit={(v) =>
            rpc.memberships.create({
              ...input,
              plan: v.plan!,
              fee: toMinor(v.fee!, school.precision),
              start: v.start!,
              end: v.end || undefined,
            })
          }
        />
      )}
      {panel === "fee" && (
        <EditForm
          title="Generar cuota"
          close={close}
          fields={[
            {
              name: "period",
              type: "month",
              label: "Período",
              initial: fmt.today.slice(0, 7),
            },
          ]}
          submit={async (v) => {
            if (
              !(await rpc.fees.generate({
                membershipId: member,
                period: v.period!,
              }))
            )
              throw new UserError(
                "No se generó una nueva cuota para este período.",
              );
          }}
        />
      )}
    </section>
  );
}
export default function Students() {
  const { page, id, go } = useView();
  if (page === "expediente" && id)
    return <Details key={id} studentId={id} close={() => go("alumnos")} />;
  return <Directory />;
}
function Directory() {
  const { go, id, wide, can, online } = useView(),
    action = useAction();
  const [raw, search] = useState(""),
    [term, setTerm] = useState(""),
    [archived, setArchived] = useState(false),
    [asc, sort] = useState(true),
    [filters, toggle] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTerm(raw.trim()), 250);
    return () => clearTimeout(timer);
  }, [raw]);
  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"],[role="alertdialog"]')
      ) {
        const input = document.querySelector<HTMLInputElement>(".search input");
        if (input) {
          e.preventDefault();
          input.focus();
          input.select();
        }
      }
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);
  const q = usePages(["directory", term, asc, archived], (cursor) =>
    rpc.students.list({
      cursor,
      search: term || undefined,
      sort: asc ? "asc" : "desc",
      sortBy: "name",
      archived,
    }),
  );
  const [restore, requestRestore] = useState("");
  const selected = id && id !== "nuevo" ? id : null;
  const close = () => go("alumnos");
  function open(key: string) {
    if (archived) {
      if (can("students.restore")) requestRestore(key);
      return;
    }
    if (can("students.get")) go("alumnos", key);
  }
  return (
    <>
      <Heading title="Alumnos">
        {can("students.create") && can("ranks.list") && (
          <Button
            variant="action"
            disabled={!online}
            onClick={() => go("alumnos", "nuevo")}
          >
            <Plus /> Nuevo alumno
          </Button>
        )}
      </Heading>
      <div className={selected && wide ? "directory split" : ""}>
        {(!selected || wide) && (
          <div>
            <div className="toolbar">
              <Label className="search">
                <Search size={20} />
                <Input
                  type="search"
                  aria-label="Buscar alumno"
                  maxLength={200}
                  placeholder="Nombre o código JDK"
                  value={raw}
                  onChange={(e) => search(e.target.value)}
                />
              </Label>
              <Button
                variant="outline"
                aria-label="Filtros"
                aria-pressed={archived || filters}
                onClick={() => toggle(!filters)}
              >
                <SlidersHorizontal size={18} />
                {wide ? "Filtros" : ""}
              </Button>
            </div>
            {filters && (
              <div className="tools">
                <Label htmlFor="archived" className="check">
                  <Checkbox
                    id="archived"
                    checked={archived}
                    onCheckedChange={(checked) => {
                      close();
                      setArchived(checked);
                    }}
                  />
                  Archivados
                </Label>
                <Button variant="outline" onClick={() => sort(!asc)}>
                  Apellido {asc ? "↑" : "↓"}
                </Button>
              </div>
            )}
            <State query={q} shape="directory" />
            {q.data && !q.items.length && (
              <Empty>No se encontraron alumnos.</Empty>
            )}
            {q.items.length > 0 &&
              (wide ? (
                <Suspense fallback={<Loading shape="directory" />}>
                  <Table
                    items={q.items}
                    sort={() => sort(!asc)}
                    selected={selected ?? undefined}
                    ascending={asc}
                    select={open}
                  />
                </Suspense>
              ) : (
                q.items.map((r) => (
                  <Row
                    key={r.studentId}
                    avatar={full(r)}
                    title={full(r)}
                    detail={
                      <>
                        {r.studentId} · <Belt name={r.rankName} />
                        {r.groupNames && " · " + r.groupNames}
                      </>
                    }
                    onClick={() => open(r.studentId)}
                  />
                ))
              ))}
            <More {...q.more} />
          </div>
        )}
        {selected && (
          <Details key={selected} studentId={selected} close={close} />
        )}
      </div>
      {restore && (
        <Confirmation
          title="¿Restaurar este alumno?"
          description={restore}
          action="Restaurar"
          onCancel={() => requestRestore("")}
          onConfirm={() => {
            requestRestore("");
            void action.run(async () => {
              await rpc.students.restore({ studentId: restore });
            });
          }}
        />
      )}
      {id === "nuevo" && can("students.create") && can("ranks.list") && (
        <StudentEditor close={close} />
      )}
    </>
  );
}
