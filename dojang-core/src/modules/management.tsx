import { StudentName } from "./student-name";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartNoAxesColumn,
  Mail,
  Search,
  UsersRound,
  Plus,
  ChevronRight,
} from "lucide-react";
import { Loading } from "../components/ui/loading";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert } from "@/components/ui/alert";
import { useState, useEffect, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, rpc, type Item } from "../client/client";
import { usePages } from "../client/pages";
import { useView, roles, isRole, titles } from "../lib/navigation";
import { full, label } from "../lib/format";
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

type Account = Item<typeof rpc.accounts.list>;
function AccountOptions({ user, close }: { user: Account; close: () => void }) {
  const [step, set] = useState("");
  const actions = {
    restore: "Restaurar cuenta",
    suspend: "Suspender cuenta",
    revokeSessions: "Cerrar todas las sesiones",
  } as const;
  if (!step)
    return (
      <Modal close={close} title={user.name}>
        <p>{user.email}</p>
        {Object.entries(actions)
          .filter(([k]) => k !== (user.banned ? "suspend" : "restore"))
          .map(([key, name]) => (
            <Button variant="outline" key={key} onClick={() => set(key)}>
              {name}
            </Button>
          ))}
      </Modal>
    );
  return (
    <EditForm
      title={actions[step as keyof typeof actions]}
      fields={[reason]}
      close={close}
      submit={async (v) => {
        if (
          step === "restore" ||
          step === "suspend" ||
          step === "revokeSessions"
        )
          await rpc.accounts[step]({ id: user.id, reason: v.reason! });
      }}
    >
      <p>{user.email}</p>
    </EditForm>
  );
}
function Accounts() {
  const { can } = useView();
  const [history, select] = useState(false);
  const [text, search] = useState("");
  const [term, filter] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => filter(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);
  const users = usePages(
    term ? ["users", term] : ["users"],
    (cursor) => rpc.accounts.list({ cursor, search: term || undefined }),
    !history,
  );
  const invites = usePages(
    term ? ["invites", term] : ["invites"],
    (cursor) =>
      rpc.accounts.listInvitations({ cursor, search: term || undefined }),
    history,
  );
  const [user, set] = useState<Account>(),
    [invite, show] = useState(false);
  const act = useAction();
  return (
    <>
      <Heading title={titles.cuentas}>
        {can("accounts.invite") && (
          <Button variant="action" onClick={() => show(true)}>
            <Plus />
            Invitar
          </Button>
        )}
      </Heading>
      <div className="directory">
        <div className="index-panel">
          <div className="index-controls">
            <div className="toolbar">
              <Label className="search">
                <Search size={20} />
                <Input
                  type="search"
                  aria-label={history ? "Buscar invitación" : "Buscar cuenta"}
                  placeholder={history ? "Correo" : "Nombre o correo"}
                  maxLength={200}
                  value={text}
                  onChange={(e) => search(e.target.value)}
                />
              </Label>
            </div>
            {can("accounts.listInvitations") && (
              <div
                className="scope"
                role="group"
                aria-label="Accesos"
                data-archived={history}
              >
                {[false, true].map((value) => (
                  <Button
                    key={String(value)}
                    variant="plain"
                    aria-pressed={history === value}
                    onClick={() => {
                      if (history !== value) {
                        select(value);
                        search("");
                        filter("");
                      }
                    }}
                  >
                    {value ? <Mail size={16} /> : <UsersRound size={16} />}
                    {value ? "Invitaciones" : "Cuentas"}
                  </Button>
                ))}
              </div>
            )}
          </div>
          {!history ? (
            <>
              <State query={users} shape="people" />
              {users.data && !users.items.length && (
                <Empty>
                  {term
                    ? "No se encontraron cuentas."
                    : "No hay cuentas registradas."}
                </Empty>
              )}
              {users.items.length > 0 && (
                <Table aria-label="Cuentas" className="account-table">
                  <TableHeader>
                    <TableRow>
                      {["Nombre", "Correo", "Roles", "Estado"].map((h) => (
                        <TableHead scope="col" key={h}>
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.items.map((u) => (
                      <TableRow
                        key={u.id}
                        className="cursor-pointer"
                        onClick={() => set(u)}
                      >
                        <TableCell>
                          <Button variant="plain" className="student-link">
                            <Avatar name={u.name} />
                            <span>{u.name}</span>
                          </Button>
                        </TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>
                          {u.role
                            ?.split(",")
                            .map((r) => (isRole(r) ? roles[r] : r))
                            .join(", ") || "—"}
                        </TableCell>
                        <TableCell>
                          <div className="group-cell">
                            <span
                              className={
                                u.banned
                                  ? "text-destructive"
                                  : "text-emerald-800"
                              }
                            >
                              {u.banned ? "Suspendida" : "Activa"}
                            </span>
                            <ChevronRight size={16} aria-hidden />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              <More {...users.more} />
            </>
          ) : (
            <>
              <State query={invites} shape="rows" count={2} />
              {invites.data && !invites.items.length && (
                <Empty icon={Mail}>
                  {term
                    ? "No se encontraron invitaciones."
                    : "No hay invitaciones."}
                </Empty>
              )}
              {invites.items.length > 0 && (
                <Table
                  aria-label="Invitaciones"
                  className="account-table invitation-list"
                >
                  <TableHeader>
                    <TableRow>
                      {["Correo", "Rol", "Estado", "Acciones"].map((h) => (
                        <TableHead key={h} scope="col">
                          {h}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invites.items.map((i) => (
                      <TableRow key={i.id}>
                        <TableCell>{i.email}</TableCell>
                        <TableCell>
                          {isRole(i.role) ? roles[i.role] : i.role}
                        </TableCell>
                        <TableCell>{label(i.state)}</TableCell>
                        <TableCell>
                          {i.state === "pending" && (
                            <div className="tools">
                              {(
                                [
                                  "resendInvitation",
                                  "revokeInvitation",
                                ] as const
                              ).map((key) => {
                                const title =
                                  key === "resendInvitation"
                                    ? "Reenviar"
                                    : "Revocar";
                                return (
                                  <ConfirmButton
                                    title={
                                      "¿" +
                                      title +
                                      " la invitación de " +
                                      i.email +
                                      "?"
                                    }
                                    action={title}
                                    destructive={key === "revokeInvitation"}
                                    variant="outline"
                                    key={key}
                                    disabled={act.busy}
                                    onConfirm={() => {
                                      void act.run(async () => {
                                        await rpc.accounts[key]({ id: i.id });
                                      });
                                    }}
                                  >
                                    {title}
                                  </ConfirmButton>
                                );
                              })}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              <More {...invites.more} />
            </>
          )}
        </div>
      </div>
      {user && <AccountOptions user={user} close={() => set(undefined)} />}
      {invite && (
        <EditForm
          title="Invitar administrador"
          button="Verifiqué la identidad · Enviar"
          fields={[{ name: "email", label: "Correo", type: "email" }]}
          close={() => show(false)}
          submit={(v) =>
            rpc.accounts.invite({
              email: v.email!,
              role: "admin",
              verified: true,
            })
          }
        >
          <p>
            Para invitar a un estudiante o responsable, abre el expediente del
            alumno.
          </p>
        </EditForm>
      )}
    </>
  );
}
const AttendanceChart = lazy(() => import("./attendance-chart"));
function Reports() {
  const [graph, show] = useState(false);
  const { fmt } = useView();
  const [from, start] = useState(fmt.today.slice(0, 8) + "01"),
    [to, end] = useState(fmt.today);
  const q = usePages(
    ["report", from, to],
    (cursor) =>
      rpc.reports.attendance({ cursor, startDate: from, endDate: to }),
    !!from && !!to && from <= to,
  );
  return (
    <div className="directory">
      <h2>Asistencia por alumno</h2>
      <div className="tools">
        <Label>
          Desde
          <Input
            type="date"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </Label>
        <Label>
          Hasta
          <Input type="date" value={to} onChange={(e) => end(e.target.value)} />
        </Label>
      </div>
      {from && to && from <= to ? (
        <State query={q} shape="rows" />
      ) : (
        <Alert variant="destructive">Revisa el período seleccionado.</Alert>
      )}
      {q.data && !q.items.length && (
        <Empty
          icon={ChartNoAxesColumn}
          hint="Selecciona otro intervalo de fechas para consultar el informe."
        >
          Sin asistencia en este período.
        </Empty>
      )}
      {!!q.items.length && (
        <>
          <Button
            variant="outline"
            aria-pressed={graph}
            onClick={() => show(!graph)}
          >
            Gráfico de asistencia
          </Button>
          {graph && (
            <Suspense
              fallback={<Loading shape="chart" count={q.items.length} />}
            >
              <AttendanceChart rows={q.items} />
            </Suspense>
          )}
        </>
      )}
      {q.items.length > 0 && (
        <Table className="report-table" aria-label="Asistencia por alumno">
          <TableHeader>
            <TableRow>
              {[
                "Alumno",
                "Presentes",
                "Tardes",
                "Ausentes",
                "Justificadas",
                "Asistencia",
              ].map((label) => (
                <TableHead scope="col" key={label}>
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.items.map((r) => (
              <TableRow key={r.studentId}>
                <TableCell>
                  <div className="table-person">
                    <StudentName student={r} />
                  </div>
                </TableCell>
                <TableCell>
                  {r.present}
                  <span> presentes</span>
                </TableCell>
                <TableCell>
                  {r.late}
                  <span> tardes</span>
                </TableCell>
                <TableCell>
                  {r.absent}
                  <span> ausentes</span>
                </TableCell>
                <TableCell>
                  {r.excused}
                  <span> justificadas</span>
                </TableCell>
                <TableCell>
                  {r.attendancePercent === null ? (
                    "—"
                  ) : (
                    <>
                      <strong>{r.attendancePercent} %</strong>
                      <Progress
                        max={100}
                        value={r.attendancePercent}
                        aria-label={full(r)}
                      />
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <More {...q.more} />
    </div>
  );
}
function Settings() {
  const q = useQuery(api.settings.get.queryOptions({ input: {} })),
    [edit, set] = useState(false);
  const s = q.data;
  const editButton = (
    <Button
      className="mt-5"
      variant="default"
      disabled={!s}
      onClick={() => set(true)}
    >
      Editar configuración
    </Button>
  );
  if (!s)
    return (
      <div className="reading">
        <State query={q} shape="settings" />
        {editButton}
      </div>
    );
  const fields: Field[] = [
    { name: "name", section: "Datos de la academia", label: "Academia" },
    { name: "address", label: "Dirección" },
    { name: "phone", label: "Teléfono" },
    { name: "timezone", section: "Región", half: true, label: "Zona horaria" },
    { name: "locale", half: true, label: "Idioma y región" },
    {
      name: "adultAge",
      section: "Reglas de la academia",
      half: true,
      label: "Mayoría de edad",
      type: "number",
      min: 1,
      max: 100,
    },
    {
      name: "correctionHours",
      half: true,
      label: "Horas para corregir asistencia",
      type: "number",
      max: 720,
    },
    {
      name: "lateMinutes",
      label: "Tolerancia después del inicio (minutos)",
      type: "number",
      min: 0,
      max: 180,
    },
  ];
  const values = fields.map((f) => ({
    ...f,
    initial: String(s[f.name as keyof typeof s] ?? ""),
  }));
  return (
    <div className="reading">
      {values.map((f) => (
        <div key={f.name}>
          {f.section && <h3 className="field-heading">{f.section}</h3>}
          <Row
            title={f.label}
            end={
              f.options?.find((o) => o[0] === f.initial)?.[1] ??
              (f.initial || "—")
            }
          />
        </div>
      ))}
      {editButton}
      {edit && (
        <EditForm
          title="Configuración"
          fields={values}
          close={() => set(false)}
          submit={(v) =>
            rpc.settings.update({
              config: {
                ...s,
                name: v.name!,
                address: v.address!,
                phone: v.phone!,
                timezone: v.timezone!,
                locale: v.locale!,
                adultAge: Number(v.adultAge),
                correctionHours: Number(v.correctionHours),
                lateMinutes: Number(v.lateMinutes),
              },
            })
          }
        />
      )}
    </div>
  );
}
export default function Management() {
  const { page } = useView();
  return (
    <>
      {page !== "cuentas" && <Heading title={titles[page]} />}
      {page === "cuentas" ? (
        <Accounts />
      ) : page === "informes" ? (
        <Reports />
      ) : (
        <Settings />
      )}
    </>
  );
}
