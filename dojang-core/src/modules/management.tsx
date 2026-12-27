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
    grantPermission: "Otorgar permiso",
    revokePermission: "Revocar permiso",
  } as const;
  const auth = step === "grantPermission" || step === "revokePermission";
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
  const fields: Field[] = [];
  if (auth)
    fields.push({
      name: "permission",
      label: "Permiso",
      options: [["promotions.approve", "Aprobar ascensos"]],
    });
  return (
    <EditForm
      title={actions[step as keyof typeof actions]}
      fields={[...fields, reason]}
      close={close}
      submit={async (v) => {
        if (step === "grantPermission" || step === "revokePermission")
          await rpc.accounts[step]({
            userId: user.id,
            permission: v.permission as "promotions.approve",
            reason: v.reason!,
          });
        else if (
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
          <Empty>No hay invitaciones.</Empty>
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
          title="Invitar al personal"
          button="Verifiqué la identidad · Enviar"
          fields={[
            { name: "email", label: "Correo", type: "email" },
            {
              name: "role",
              label: "Rol",
              options: [
                ["admin", "Administración"],

                ["coach", "Entrenador"],
              ],
            },
            {
              name: "id",
              label: "Código JDK del instructor",
              showFor: { name: "role", values: ["coach"] },
              optional: true,
            },
          ]}
          close={() => show(false)}
          submit={(v) =>
            rpc.accounts.invite({
              email: v.email!,
              role: v.role as "admin" | "coach",
              verified: true,
              studentId: v.role === "coach" ? v.id?.toUpperCase() : undefined,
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
        <Empty>Sin asistencia en este período.</Empty>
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
      {q.items.map((r) => (
        <div key={r.studentId}>
          <Row
            title={full(r)}
            detail={
              r.present +
              " presentes · " +
              r.absent +
              " ausentes · " +
              r.excused +
              " justificadas"
            }
            end={
              r.attendancePercent === null ? "—" : r.attendancePercent + " %"
            }
          />
          {r.attendancePercent !== null && (
            <Progress
              max={100}
              value={r.attendancePercent}
              aria-label={full(r)}
            />
          )}
        </div>
      ))}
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
    { name: "name", label: "Academia" },
    { name: "address", label: "Dirección" },
    { name: "phone", label: "Teléfono" },
    { name: "timezone", label: "Zona horaria" },
    { name: "locale", label: "Idioma y región" },
    {
      name: "billingDay",
      label: "Día de cobro",
      type: "number",
      min: 1,
      max: 31,
    },
    { name: "graceDays", label: "Días de gracia", type: "number", max: 90 },
    {
      name: "firstMonth",
      label: "Primer mes",
      options: [
        ["full", "Completo"],
        ["next", "Mes siguiente"],
        ["prorated", "Proporcional"],
      ],
    },
    { name: "receiptPrefix", label: "Prefijo del recibo" },
    {
      name: "adultAge",
      label: "Mayoría de edad",
      type: "number",
      min: 1,
      max: 100,
    },
    {
      name: "correctionHours",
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
      <Row title="Moneda" end={s.currency} />
      {values.map((f) => (
        <Row
          key={f.name}
          title={f.label}
          end={
            f.options?.find((o) => o[0] === f.initial)?.[1] ??
            (f.initial || "—")
          }
        />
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
                billingDay: Number(v.billingDay),
                graceDays: Number(v.graceDays),
                firstMonth: v.firstMonth as typeof s.firstMonth,
                receiptPrefix: v.receiptPrefix!,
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
