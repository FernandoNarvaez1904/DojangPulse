import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChartNoAxesColumn, Mail } from "lucide-react";
import { Loading } from "../components/ui/loading";
import { ConfirmButton } from "@/components/ui/confirmation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert } from "@/components/ui/alert";
import { useState, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, rpc, type Item } from "../client/client";
import { usePages } from "../client/pages";
import { useView, roles, isRole, titles } from "../lib/navigation";
import { full, label } from "../lib/format";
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
  const users = usePages(["users"], (cursor) => rpc.accounts.list({ cursor }));
  const invites = usePages(["invites"], (cursor) =>
    rpc.accounts.listInvitations({ cursor }),
  );
  const [user, set] = useState<Account>(),
    [invite, show] = useState(false);
  const act = useAction();
  return (
    <div className="split">
      <div>
        <h2>Personal y familias</h2>
        <State query={users} shape="people" />
        {users.data && !users.items.length && (
          <Empty>No hay cuentas registradas.</Empty>
        )}
        {users.items.map((u) => (
          <Row
            key={u.id}
            title={u.name}
            detail={u.email}
            end={
              u.banned
                ? "Suspendida"
                : u.role
                    ?.split(",")
                    .map((r) => (isRole(r) ? roles[r] : r))
                    .join(", ")
            }
            onClick={() => set(u)}
          />
        ))}
        <More {...users.more} />
      </div>
      <div>
        <div className="spread">
          <h2>Invitaciones</h2>
          <Button variant="action" onClick={() => show(true)}>
            Invitar
          </Button>
        </div>
        <State query={invites} shape="rows" count={2} />
        {invites.data && !invites.items.length && (
          <Empty icon={Mail}>No hay invitaciones.</Empty>
        )}
        {invites.items.map((i) => (
          <div key={i.id}>
            <Row
              title={i.email}
              detail={isRole(i.role) ? roles[i.role] : i.role}
              end={label(i.state)}
            />
            {i.state === "pending" && (
              <div className="tools">
                {(["resendInvitation", "revokeInvitation"] as const).map(
                  (key) => {
                    const title =
                      key === "resendInvitation" ? "Reenviar" : "Revocar";
                    return (
                      <ConfirmButton
                        title={
                          "¿" + title + " la invitación de " + i.email + "?"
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
                  },
                )}
              </div>
            )}
          </div>
        ))}
        <More {...invites.more} />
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
    </div>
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
    <div className="reading">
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
                  <strong>{full(r)}</strong>
                </TableCell>
                <TableCell>
                  {r.present}
                  <span> presentes</span>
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
      <Heading title={titles[page]} />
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
