import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FileDown } from "lucide-react";
import { api, rpc, UserError, type Item } from "../client/client";
import { usePages } from "../client/pages";
import {
  Row,
  Heading,
  State,
  Empty,
  More,
  Modal,
  useAction,
} from "../components/ui/common";
import { EditForm, reason } from "../components/ui/form";
import { useView } from "../lib/navigation";
import { toMinor, label, localDate, full } from "../lib/format";

type Fee = Item<typeof rpc.billing.getStatement>;
type Method = Parameters<typeof rpc.payments.record>[0]["method"];
type Invoice = Fee & { studentId: string; studentName?: string | null };
type Change = { id: string; kind: "reverse" | "adjust"; currency: string };
function Receipt(props: { student: string; id: string }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);
  async function download() {
    setBusy(true);
    setError("");
    try {
      for (let n = 0; n < 4; n++) {
        const result = await fetch(
          "/files/receipt/" + props.student + "/" + props.id,
          { signal: controller.signal },
        );
        if (result.status === 202) {
          setError("Preparando recibo…");
          await new Promise((resolve) =>
            setTimeout(
              resolve,
              Number(result.headers.get("Retry-After") ?? 10) * 1000,
            ),
          );
          continue;
        }
        if (!result.ok) throw Error();
        const link = document.createElement("a");
        link.download = "Recibo-" + props.id + ".pdf";
        link.href = URL.createObjectURL(await result.blob());
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        setError("");
        return;
      }
      setError("Recibo en proceso. Intenta más tarde.");
    } catch {
      setError("No se pudo obtener el recibo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <Button variant="link" busy={busy} onClick={() => void download()}>
        <FileDown size={17} />
        Recibo
      </Button>
      {error && <small role="status">{error}</small>}
    </div>
  );
}
function Payment(props: { fee: Invoice; close: () => void }) {
  const { fmt, can, online, school } = useView(),
    action = useAction();
  const f = props.fee;
  const [raw, setRaw] = useState(
    (f.outstanding / 10 ** school.precision).toFixed(school.precision),
  );
  const [method, setMethod] = useState<Method>("cash"),
    [reference, setReference] = useState(""),
    [review, setReview] = useState(false);
  const [receipt, setReceipt] = useState(""),
    [key, changeKey] = useState(() => crypto.randomUUID());
  const amount = toMinor(raw, school.precision),
    valid = amount > 0 && amount <= f.outstanding;
  const money = (n: number) => fmt.money(n, f.currency);
  async function post() {
    await action.run(async () => {
      const posted = await rpc.payments.record({
        feeId: f.id,
        amount,
        method,
        reference: reference.trim() || undefined,
        idempotencyKey: key,
      });
      setReceipt(posted.receiptId);
    }, "Pago registrado");
  }
  return (
    <Modal
      title={
        receipt
          ? "Pago registrado"
          : review
            ? "Confirmar pago"
            : "Registrar pago"
      }
      close={props.close}
      busy={action.busy}
      dirty={!receipt && review}
    >
      <div>
        <h2>{f.studentName || f.studentId}</h2>
        <p>
          {f.source === "monthly" ? "Mensualidad" : "Examen"} · {f.period}
        </p>
      </div>
      {receipt ? (
        <>
          <p>
            {money(amount)} · {label(method)}
          </p>
          {can("receipts.get") && (
            <Receipt student={f.studentId} id={receipt} />
          )}
          <Button variant="outline" onClick={props.close}>
            Listo
          </Button>
        </>
      ) : (
        <>
          {!review ? (
            <>
              <Label>
                Monto en {f.currency}
                <Input
                  inputMode="decimal"
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                  aria-invalid={!valid}
                />
              </Label>
              {!valid && (
                <small role="alert">
                  Ingresa un monto positivo de hasta {money(f.outstanding)}.
                </small>
              )}
              <Label>
                Método
                <NativeSelect
                  value={method}
                  onChange={(e) => setMethod(e.target.value as Method)}
                >
                  {["cash", "transfer", "terminal", "other"].map((m) => (
                    <NativeSelectOption key={m} value={m}>
                      {label(m)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Label>
              <Label>
                Referencia (opcional)
                <Input
                  value={reference}
                  maxLength={200}
                  onChange={(e) => setReference(e.target.value)}
                />
              </Label>
            </>
          ) : (
            <p>
              {label(method)} {reference}
            </p>
          )}
          <div>
            <Row title="Saldo actual" end={money(f.outstanding)} />
            <Row title="Pago" end={valid ? money(amount) : "—"} />
            <Row
              title="Saldo restante"
              end={<b>{valid ? money(f.outstanding - amount) : "—"}</b>}
            />
          </div>
          {action.error && (
            <Alert variant="destructive">
              {action.error} Verifica los movimientos antes de cambiar el pago.
            </Alert>
          )}
          <Button
            variant="action"
            disabled={!valid || !online}
            busy={action.busy}
            onClick={() => (review ? void post() : setReview(true))}
          >
            {review ? "Confirmar pago" : "Revisar pago"}
            <ArrowRight size={18} />
          </Button>
          {review && (
            <Button
              variant="outline"
              disabled={action.busy}
              onClick={() => {
                changeKey(crypto.randomUUID());
                setReview(false);
              }}
            >
              Editar
            </Button>
          )}
        </>
      )}
    </Modal>
  );
}
function Correction(props: { change: Change; close: () => void }) {
  const { school } = useView();
  const [keys] = useState(() => new Map<string, string>());
  const { kind, currency, id } = props.change;
  return (
    <EditForm
      title={kind === "reverse" ? "Revertir pago" : "Ajustar cuota"}
      close={props.close}
      button="Confirmar"
      fields={[
        ...(kind === "adjust"
          ? [
              {
                name: "sign",
                label: "Cambio",
                options: [
                  ["1", "Aumentar"],
                  ["-1", "Reducir"],
                ] as [string, string][],
              },
            ]
          : []),
        { name: "amount", label: "Monto en " + currency, type: "money" },
        reason,
      ]}
      submit={async (v) => {
        const amount = toMinor(v.amount!, school.precision);
        if (!amount || amount < 0) throw new UserError("Verifica el monto.");
        const fingerprint = JSON.stringify(v),
          idempotencyKey = keys.get(fingerprint) ?? crypto.randomUUID();
        keys.set(fingerprint, idempotencyKey);
        if (kind === "reverse")
          await rpc.payments.reverse({
            paymentId: id,
            amount,
            reason: v.reason!,
            idempotencyKey,
          });
        else
          await rpc.fees.adjust({
            feeId: id,
            delta: Number(v.sign) * amount,
            reason: v.reason!,
            idempotencyKey,
          });
      }}
    />
  );
}
export default function Billing(props: { family?: string }) {
  const { fmt, school, go, id, can } = useView(),
    studentId = props.family ?? id ?? "";
  const [fee, pay] = useState<Invoice>(),
    [change, correct] = useState<Change>(),
    [overdue, toggle] = useState(false);
  const [tab, setTab] = useState("Cuotas");
  const options = { studentId, sort: "desc" as const };
  const outstanding = usePages(
    ["debts", overdue],
    (cursor) => rpc.fees.getOutstanding({ cursor, overdueOnly: overdue }),
    !studentId && !props.family,
  );
  const student = useQuery({
    ...api.students.get.queryOptions({ input: { studentId } }),
    enabled: !!studentId && !props.family && can("students.get"),
  });
  const statement = usePages(
    ["statement", studentId],
    (cursor) => rpc.billing.getStatement({ ...options, cursor }),
    !!studentId && tab === "Cuotas" && can("billing.getStatement"),
  );
  const ledger = usePages(
    ["ledger", studentId],
    (cursor) => rpc.billing.getTransactions({ ...options, cursor }),
    !!studentId &&
      tab === "Movimientos" &&
      !props.family &&
      can("billing.getTransactions"),
  );
  const receipts = usePages(
    ["receipts", studentId],
    (cursor) => rpc.receipts.list({ ...options, cursor }),
    !!studentId && tab === "Recibos" && can("receipts.list"),
  );
  const query = !studentId
    ? outstanding
    : tab === "Cuotas"
      ? statement
      : tab === "Movimientos"
        ? ledger
        : receipts;
  const name = student.data ? full(student.data) : studentId;
  function row(f: Invoice) {
    return (
      <div className="line flex-wrap" key={f.id}>
        <Button
          variant="plain"
          className="flex-1 text-left"
          disabled={!!studentId}
          onClick={() => go("cobros", f.studentId)}
        >
          <strong>
            {studentId
              ? (f.source === "monthly" ? "Mensualidad" : "Examen") +
                " · " +
                f.period
              : f.studentName || f.studentId}
          </strong>
          <small>
            {f.overdue ? "Vencida" : "Vence"} · {fmt.date(f.dueOn)}
            {!studentId
              ? " · " + (f.source === "monthly" ? "Mensualidad" : "Examen")
              : ""}
          </small>
        </Button>
        <b className={f.overdue ? "debt" : ""}>
          {fmt.money(f.outstanding, f.currency)}
        </b>
        {!props.family && can("payments.record") && f.outstanding > 0 && (
          <Button variant="outline" onClick={() => pay(f)}>
            Cobrar
          </Button>
        )}
        {!props.family && studentId && can("fees.adjust") && (
          <Button
            variant="outline"
            onClick={() =>
              correct({ id: f.id, currency: f.currency, kind: "adjust" })
            }
          >
            Ajustar
          </Button>
        )}
      </div>
    );
  }
  return (
    <div className="ledger">
      {!props.family && (
        <Heading
          title={studentId ? name : "Cuotas pendientes"}
          back={
            studentId
              ? () => {
                  setTab("Cuotas");
                  go("cobros");
                }
              : undefined
          }
        />
      )}
      {studentId ? (
        <ToggleGroup
          className="my-4"
          aria-label="Estado de cuenta"
          variant="outline"
          value={[tab]}
          onValueChange={(v) => {
            if (v[0]) setTab(v[0]);
          }}
        >
          {[
            "Cuotas",
            ...(!props.family && can("billing.getTransactions")
              ? ["Movimientos"]
              : []),
            ...(can("receipts.list") ? ["Recibos"] : []),
          ].map((t) => (
            <ToggleGroupItem key={t} value={t}>
              {t}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : (
        <div className="tools">
          <Label htmlFor="overdue" className="check">
            <Checkbox id="overdue" checked={overdue} onCheckedChange={toggle} />{" "}
            Solo vencidas
          </Label>
          {can("students.list") && (
            <Button variant="outline" onClick={() => go("alumnos")}>
              Buscar alumno
            </Button>
          )}
        </div>
      )}
      <State query={query} shape="ledger" />
      {!studentId
        ? outstanding.items.map(row)
        : tab === "Cuotas"
          ? statement.items.map((f) =>
              row({ ...f, studentId, studentName: name }),
            )
          : tab === "Recibos"
            ? receipts.items.map((r) => (
                <Row
                  key={r.id}
                  title={fmt.money(r.amountMinor)}
                  detail={
                    fmt.date(localDate(school.timezone, r.recordedAt)) +
                    (r.reversed ? " · Reversión " + fmt.money(r.reversed) : "")
                  }
                  end={
                    can("receipts.get") && (
                      <Receipt student={studentId} id={r.id} />
                    )
                  }
                />
              ))
            : ledger.items.map((r, i) => (
                <Row
                  key={i}
                  title={
                    label(r.kind) + " · " + fmt.money(r.amountMinor, r.currency)
                  }
                  detail={
                    fmt.date(localDate(school.timezone, r.recordedAt)) +
                    " · " +
                    (r.reason ?? label(r.method ?? ""))
                  }
                  end={
                    r.kind === "payment" &&
                    r.paymentId &&
                    can("payments.reverse") && (
                      <Button
                        variant="outline"
                        onClick={() =>
                          correct({
                            kind: "reverse",
                            id: r.paymentId!,
                            currency: r.currency,
                          })
                        }
                      >
                        Revertir
                      </Button>
                    )
                  }
                />
              ))}
      {!query.items.length && !query.isPending && !query.error && (
        <Empty>No hay registros para esta selección.</Empty>
      )}
      <More {...query.more} />
      {fee && <Payment fee={fee} close={() => pay(undefined)} />}
      {change && (
        <Correction change={change} close={() => correct(undefined)} />
      )}
    </div>
  );
}
