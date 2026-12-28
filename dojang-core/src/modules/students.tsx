import StudentHistory from "./student-history";
import { Tabs } from "../components/ui/tabs";
import { bloodType } from "../lib/blood-type";
import { StudentName } from "./student-name";

import { Belt } from "../components/ui/belt";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { belts, rankCode, type RankCode } from "../ranks";
import { ConfirmButton, Confirmation } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useRef, useEffect, useState, useLayoutEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  IdCard,
  Plus,
  Search,
  ArrowDownAZ,
  ArrowUpZA,
  SearchX,
  SlidersHorizontal,
  Archive,
  UsersRound,
  Camera,
} from "lucide-react";
import { api, rpc, UserError } from "../client/client";
import { usePages } from "../client/pages";
import { useView } from "../lib/navigation";
import { full } from "../lib/format";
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
import Table from "./student-table";
type Profile = Awaited<ReturnType<typeof rpc.students.get>>;
type EditorProps = {
  profile?: Profile;
  close: () => void;
};
export function StudentEditor(props: EditorProps) {
  const { go } = useView();
  const created = useRef<string | null>(null);
  const p = props.profile;
  const ranks = useQuery({
    ...api.ranks.list.queryOptions({ input: { limit: 100 } }),
    enabled: !p,
  });
  const fields: Field[] = [
    {
      name: "firstName",
      label: "Nombres",
      half: true,
      section: "Datos personales",
    },
    { name: "lastName", label: "Apellidos", half: true },
    { name: "birthDate", label: "Fecha de nacimiento", type: "date" },
    {
      name: "weight",
      label: "Peso (kg)",
      type: "number",
      decimal: true,
      min: 0.01,
      optional: true,
      half: true,
    },
    {
      name: "height",
      label: "Altura (cm)",
      type: "number",
      decimal: true,
      min: 0.01,
      optional: true,
      half: true,
    },
    {
      name: "email",
      label: "Correo",
      type: "email",
      optional: true,
      section: "Contacto",
      half: true,
    },
    {
      name: "phone",
      label: "Teléfono",
      type: "tel",
      optional: true,
      half: true,
    },
    { name: "address", label: "Dirección", optional: true },
  ];
  return (
    <EditForm
      title={p ? "Editar alumno" : "Nuevo alumno"}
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
                section: "Formación",
                label: "Grado",
                source: ranks,
                options:
                  ranks.data?.items.map(
                    (r) => [r.id, r.name] as [string, string],
                  ) ?? [],
              },
            ]
          : []),
      ]}
      submit={async (v) => {
        const info = {
          firstName: v.firstName!,
          lastName: v.lastName!,
          birthDate: v.birthDate!,
          height: v.height ? Number(v.height) : undefined,
          weight: v.weight ? Number(v.weight) : undefined,
          email: v.email || undefined,
          phone: v.phone || undefined,
          address: v.address || undefined,
        };
        if (p)
          await rpc.students.update({
            ...info,
            revision: p.revision,
            studentId: p.studentId,
          });
        else {
          const result = await rpc.students.create({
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
    queryFn: () => rpc.medical.get(input),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  if (!q.data)
    return (
      <Modal title="Ficha médica" close={props.close}>
        <State
          query={q}
          shape={can("medical.update") ? "fields" : "rows"}
          count={4}
        />
      </Modal>
    );
  if (!can("medical.update"))
    return (
      <Modal title="Ficha médica" close={props.close}>
        <Row title="Tipo de sangre" detail={q.data.bloodType ?? "Sin datos"} />
        <Row title="Alergias" detail={q.data.allergies ?? "—"} />
        <Row title="Condiciones" detail={q.data.conditions ?? "—"} />
        <Row title="Indicaciones" detail={q.data.instructions ?? "—"} />
      </Modal>
    );
  return (
    <EditForm
      title="Ficha médica"
      close={props.close}
      fields={[
        {
          name: "bloodType",
          label: "Tipo de sangre",
          options: bloodType.options.map((type) => [type, type]),
          initial: q.data.bloodType ?? "",
          optional: true,
        },
        {
          name: "allergies",
          label: "Alergias",
          initial: q.data.allergies ?? "",
          optional: true,
        },
        {
          name: "conditions",
          label: "Condiciones",
          initial: q.data.conditions ?? "",
          optional: true,
        },
        {
          name: "instructions",
          label: "Indicaciones",
          initial: q.data.instructions ?? "",
          optional: true,
        },
      ]}
      submit={(v) =>
        rpc.medical.update({
          ...input,
          bloodType: v.bloodType ? bloodType.parse(v.bloodType) : null,
          allergies: v.allergies || null,
          conditions: v.conditions || null,
          instructions: v.instructions || null,
        })
      }
    />
  );
}
function Details(props: { studentId: string; close: () => void }) {
  const { can, fmt, online } = useView(),
    { studentId } = props,
    action = useAction();
  const [panel, set] = useState(""),
    input = { studentId };
  const close = () => set("");
  const profile = useQuery({
    ...api.students.getProfile.queryOptions({ input }),
    enabled: can("students.getProfile"),
  });
  const medical = useQuery({
    queryKey: ["medical-record", input.studentId],
    queryFn: () => rpc.medical.get(input),
    enabled: can("medical.get"),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  const basic = useQuery({
    ...api.students.get.queryOptions({ input }),
    enabled: !can("students.getProfile") && can("students.get"),
  });
  const groups = useQuery({
    ...api.groups.list.queryOptions({ input: { limit: 100 } }),
    enabled: panel === "group",
  });
  const contacts = useQuery({
    ...api.contacts.list.queryOptions({ input: { limit: 100 } }),
    enabled: panel === "guardian",
  });
  // Several accounts may share one contact. Show that person once per section.
  const linkedContacts = Array.from(
    new Map(
      profile.data?.guardians.map((contact) => [contact.id, contact]),
    ).values(),
  );
  const p = profile.data ?? basic.data;
  const back = (
    <Button variant="link" onClick={props.close}>
      <ArrowLeft size={17} />
      Volver
    </Button>
  );
  if (!p)
    return (
      <>
        {back}
        <State
          shape="record"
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
    <section className="student-file">
      <div className="record-actions">
        {back}
        {can("identification.getStudentCard") && (
          <Button variant="outline" onClick={() => set("card")}>
            <IdCard />
            Ver carné
          </Button>
        )}
      </div>
      <header className="file-summary">
        <Avatar
          name={full(p)}
          image={can("students.get") ? "/files/photo/" + studentId : null}
        />
        <div>
          <code>{studentId}</code>
          <h1>{full(p)}</h1>
          {profile.data && (
            <div className="record-rank">
              <Belt name={profile.data.rankName} />
              <span>
                {profile.data.groups.map((g) => g.name).join(", ") ||
                  "Sin grupo"}
              </span>
            </div>
          )}
        </div>
      </header>
      <Tabs.Root defaultValue="profile">
        <Tabs.List aria-label="Expediente del alumno" className="activity-tabs">
          <Tabs.Tab value="profile">Perfil</Tabs.Tab>
          <Tabs.Tab value="history">Historial</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="profile">
          <div className="file-grid">
            <div className="record-safety">
              <section>
                <h2>Emergencias</h2>
                {medical.data && (
                  <>
                    <Row
                      title="Nombre"
                      detail={medical.data.emergencyName || "Sin datos"}
                    />
                    <Row
                      title="Parentesco"
                      detail={medical.data.emergencyRelationship || "Sin datos"}
                    />
                    <Row
                      title="Teléfono"
                      detail={
                        medical.data.emergencyPhone ? (
                          <a
                            className="text-primary font-semibold"
                            href={
                              "tel:" +
                              medical.data.emergencyPhone.replace(
                                /[^+0-9]/g,
                                "",
                              )
                            }
                          >
                            {medical.data.emergencyPhone}
                          </a>
                        ) : (
                          "Sin datos"
                        )
                      }
                    />
                    {can("medical.update") && (
                      <Button variant="link" onClick={() => set("emergency")}>
                        Editar contacto de emergencia
                      </Button>
                    )}
                  </>
                )}
                {linkedContacts.some((g) => g.emergency) && (
                  <h3>Contactos vinculados</h3>
                )}
                {linkedContacts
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
              </section>
              {can("medical.get") && (
                <section>
                  <h2>Ficha médica</h2>
                  <State query={medical} shape="rows" count={4} />
                  {medical.data && (
                    <>
                      <Row
                        title="Tipo de sangre"
                        detail={medical.data.bloodType ?? "Sin datos"}
                      />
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
                  {can("medical.update") &&
                    !medical.error &&
                    !medical.isPending && (
                      <Button variant="link" onClick={() => set("medical")}>
                        Editar ficha médica
                      </Button>
                    )}
                </section>
              )}
            </div>
            <div className="record-info">
              <section>
                <h2>Datos personales</h2>
                <dl>
                  <div>
                    <dt>Nacimiento</dt>
                    <dd>{fmt.date(p.birthDate)}</dd>
                  </div>
                  <div>
                    <dt>Peso</dt>
                    <dd>{p.weight == null ? "—" : p.weight + " kg"}</dd>
                  </div>
                  <div>
                    <dt>Altura</dt>
                    <dd>{p.height == null ? "—" : p.height + " cm"}</dd>
                  </div>
                  {p.email && (
                    <div>
                      <dt>Correo</dt>
                      <dd>{p.email}</dd>
                    </div>
                  )}
                  {p.phone && (
                    <div>
                      <dt>Teléfono</dt>
                      <dd>{p.phone}</dd>
                    </div>
                  )}
                  {p.address && (
                    <div>
                      <dt>Dirección</dt>
                      <dd>{p.address}</dd>
                    </div>
                  )}
                </dl>
                {can("students.update") && (
                  <div className="record-edit">
                    <Button variant="link" onClick={() => set("edit")}>
                      Editar datos
                    </Button>
                    <Button variant="link" onClick={() => set("photo")}>
                      <Camera />
                      Foto
                    </Button>
                  </div>
                )}
              </section>
              <section>
                <h2>Grupos y responsables</h2>
                {can("enrollment.create") && can("groups.list") && (
                  <Row
                    title="Inscribir en un grupo"
                    onClick={() => set("group")}
                  />
                )}
                {can("guardians.link") && can("contacts.list") && (
                  <Row
                    title="Vincular responsable"
                    onClick={() => set("guardian")}
                  />
                )}
                {linkedContacts.map((g) => (
                  <Row
                    key={g.id}
                    title={g.name}
                    detail={[g.relationship, g.phone]
                      .filter(Boolean)
                      .join(" · ")}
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
            </div>
          </div>
          {can("students.archive") && (
            <ConfirmButton
              title={
                <StudentName student={p} prefix="¿Archivar a " suffix="?" />
              }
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
        </Tabs.Panel>
        <Tabs.Panel value="history" className="profile-history">
          <StudentHistory studentId={props.studentId} />
        </Tabs.Panel>
      </Tabs.Root>
      {panel === "edit" && <StudentEditor profile={p} close={close} />}
      {panel === "emergency" && medical.data && can("medical.update") && (
        <EditForm
          title="Contacto de emergencia"
          close={close}
          fields={[
            {
              name: "name",
              label: "Nombre",
              optional: true,
              initial: medical.data.emergencyName ?? "",
            },
            {
              name: "relationship",
              label: "Parentesco",
              optional: true,
              initial: medical.data.emergencyRelationship ?? "",
            },
            {
              name: "phone",
              label: "Teléfono",
              optional: true,
              initial: medical.data.emergencyPhone ?? "",
            },
          ]}
          submit={(v) =>
            rpc.medical.update({
              ...input,
              emergencyName: v.name?.trim() || null,
              emergencyRelationship: v.relationship?.trim() || null,
              emergencyPhone: v.phone?.trim() || null,
            })
          }
        />
      )}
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
                  : (linkedContacts.find((g) => g.id === panel.split(":")[1])
                      ?.email ?? ""),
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
    </section>
  );
}
export default function Students() {
  const { page, id, go, returnClass, day } = useView();
  const recordId =
    page === "expediente" || (page === "alumnos" && id !== "nuevo")
      ? id
      : undefined;
  const [keepDirectory, retain] = useState(false);
  return (
    <>
      {(!recordId || keepDirectory) && (
        <div hidden={!!recordId}>
          <Directory hidden={!!recordId} retain={() => retain(true)} />
        </div>
      )}
      {recordId && (
        <Details
          key={recordId}
          studentId={recordId}
          close={() =>
            returnClass ? go("clases", returnClass, day) : go("alumnos")
          }
        />
      )}
    </>
  );
}
function Directory({
  hidden,
  retain,
}: {
  hidden: boolean;
  retain: () => void;
}) {
  const { go, id, wide, can, online } = useView(),
    action = useAction();
  const [raw, search] = useState(""),
    [term, setTerm] = useState(""),
    [archived, setArchived] = useState(false),
    [asc, setAsc] = useState(true),
    [sortBy, setSortBy] = useState<"name" | "rank">("name");
  function sort(field: "name" | "rank") {
    setAsc(field !== sortBy || !asc);
    setSortBy(field);
  }
  useEffect(() => {
    const timer = setTimeout(() => setTerm(raw.trim()), 250);
    return () => clearTimeout(timer);
  }, [raw]);
  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (hidden) return;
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
  }, [hidden]);
  const [filters, showFilters] = useState(false);
  const [rank, setRank] = useState<RankCode | "">("");
  const [group, setGroup] = useState("");
  const rankId = can("ranks.get") ? rank : "";
  const groupId = can("groups.list") ? group : "";
  const count = Number(!!rankId) + Number(!!groupId);
  const groups = usePages(
    ["directory-groups"],
    (cursor) => rpc.groups.list({ sortBy: "name", limit: 100, cursor }),
    filters && can("groups.list"),
  );
  const resetFilters = () => {
    setRank("");
    setGroup("");
  };
  const q = usePages(
    ["directory", term, asc, archived, rankId, groupId, sortBy],
    (cursor) =>
      rpc.students.list({
        cursor,
        search: term || undefined,
        rankId: rankId || undefined,
        groupId: groupId === "none" ? null : groupId || undefined,
        sort: asc ? "asc" : "desc",
        sortBy,
        archived,
      }),
  );
  const [restore, requestRestore] = useState("");
  const canCreate = can("students.create") && can("ranks.list");
  const close = () => go("alumnos");
  const directory = useRef<HTMLDivElement>(null);
  const origin = useRef<{ button: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    const list = directory.current;
    if (!hidden && origin.current && list) {
      const { button, top } = origin.current;
      const scroller = list.closest(".canvas");
      if (scroller) scroller.scrollTop = top;
      if (button.isConnected) button.focus({ preventScroll: true });
      origin.current = null;
    }
  }, [hidden]);
  function open(key: string, button?: HTMLElement) {
    if (archived) {
      if (can("students.restore")) requestRestore(key);
      return;
    }
    if (can("students.get")) {
      if (button)
        origin.current = {
          button,
          top: button.closest(".canvas")?.scrollTop ?? 0,
        };
      retain();
      go("expediente", key);
    }
  }
  return (
    <>
      <Heading title="Alumnos">
        {canCreate && (
          <Button
            variant="action"
            disabled={!online}
            onClick={() => go("alumnos", "nuevo")}
          >
            <Plus /> Nuevo alumno
          </Button>
        )}
      </Heading>
      <div className="directory">
        <div className="index-panel" ref={directory}>
          <div className="index-controls">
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
                size="icon"
                aria-label="Ordenar por nombre"
                title={asc ? "Orden ascendente" : "Orden descendente"}
                aria-pressed={sortBy === "name" && !asc}
                onClick={() => sort("name")}
              >
                {asc ? <ArrowDownAZ /> : <ArrowUpZA />}
              </Button>
              {!wide && can("ranks.get") && (
                <Button
                  variant="outline"
                  aria-pressed={sortBy === "rank"}
                  onClick={() => sort("rank")}
                >
                  Grado {sortBy === "rank" && (asc ? "↑" : "↓")}
                </Button>
              )}
              {(can("ranks.get") || can("groups.list")) && (
                <Button
                  variant={count ? "action" : "outline"}
                  size="icon"
                  aria-label="Filtros"
                  aria-expanded={filters}
                  title="Filtros"
                  onClick={() => showFilters(!filters)}
                >
                  <SlidersHorizontal />
                  {count > 0 && <span>{count}</span>}
                </Button>
              )}
            </div>
            <div
              role="group"
              aria-label="Estado del alumno"
              className="scope"
              data-archived={archived}
            >
              {[false, true].map((value) => (
                <Button
                  key={String(value)}
                  variant="plain"
                  aria-pressed={value === archived}
                  onClick={() => {
                    if (value !== archived) {
                      close();
                      setArchived(value);
                    }
                  }}
                >
                  {value ? <Archive size={16} /> : <UsersRound size={16} />}
                  {value ? "Archivados" : "Activos"}
                </Button>
              ))}
            </div>
          </div>
          {filters && (
            <div className="directory-filters">
              {can("ranks.get") && (
                <Label>
                  Grado
                  <NativeSelect
                    aria-label="Filtrar por grado"
                    value={rankId}
                    onChange={(e) =>
                      setRank(
                        e.target.value ? rankCode.parse(e.target.value) : "",
                      )
                    }
                  >
                    <NativeSelectOption value="">
                      Todos los grados
                    </NativeSelectOption>
                    {belts.map((b) => (
                      <NativeSelectOption key={b.code} value={b.code}>
                        {b.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Label>
              )}
              {can("groups.list") && (
                <div>
                  <Label>
                    Grupo
                    <NativeSelect
                      aria-label="Filtrar por grupo"
                      value={groupId}
                      onChange={(e) => setGroup(e.target.value)}
                    >
                      <NativeSelectOption value="">
                        Todos los grupos
                      </NativeSelectOption>
                      <NativeSelectOption value="none">
                        Sin grupo
                      </NativeSelectOption>
                      {groups.items.map((g) => (
                        <NativeSelectOption key={g.id} value={g.id}>
                          {g.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </Label>
                  {groups.error != null && <State query={groups} />}
                  <More {...groups.more} />
                </div>
              )}
              {count > 0 && (
                <Button variant="link" onClick={resetFilters}>
                  Limpiar filtros
                </Button>
              )}
            </div>
          )}
          <State query={q} shape="directory" />
          {q.data && !q.items.length && (
            <Empty
              icon={term || count ? SearchX : archived ? Archive : UsersRound}
              hint={
                count
                  ? "Prueba otro grado o grupo."
                  : term
                    ? "Prueba otro nombre o código JDK."
                    : archived
                      ? "Aquí aparecerán los alumnos que archives."
                      : canCreate
                        ? "Crea la primera ficha para empezar a organizar tu academia."
                        : "Aquí aparecerán los alumnos registrados."
              }
              action={
                count ? (
                  !filters && (
                    <Button variant="outline" onClick={resetFilters}>
                      Limpiar filtros
                    </Button>
                  )
                ) : term ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      search("");
                      setTerm("");
                      directory.current?.querySelector("input")?.focus();
                    }}
                  >
                    Limpiar búsqueda
                  </Button>
                ) : archived ? (
                  <Button variant="outline" onClick={() => setArchived(false)}>
                    Ver activos
                  </Button>
                ) : canCreate ? (
                  <Button
                    variant="outline"
                    disabled={!online}
                    onClick={() => go("alumnos", "nuevo")}
                  >
                    Crear primera ficha
                  </Button>
                ) : undefined
              }
            >
              No se encontraron alumnos.
            </Empty>
          )}
          {q.items.length > 0 &&
            (wide ? (
              <Table
                items={q.items}
                more={q.more}
                sort={sort}
                sortBy={sortBy}
                canSortRank={can("ranks.get")}
                ascending={asc}
                select={open}
              />
            ) : (
              q.items.map((r) => (
                <Row
                  key={r.studentId}
                  avatar={full(r)}
                  avatarImage={can("students.get") ? r.photoUrl : null}
                  title={
                    <span className="student-name">
                      <span>{full(r)}</span>
                      <span className="school-id">{r.studentId}</span>
                    </span>
                  }
                  detail={
                    <span className="student-rank">
                      <Belt name={r.rankName} />
                      {r.groupNames && <span>{r.groupNames}</span>}
                    </span>
                  }
                  onClick={(button) => open(r.studentId, button)}
                />
              ))
            ))}
          {!wide && <More {...q.more} />}
        </div>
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
      {id === "nuevo" && canCreate && <StudentEditor close={close} />}
    </>
  );
}
