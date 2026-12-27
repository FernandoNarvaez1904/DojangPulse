import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  LogOut,
  Mail,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import * as z from "zod/mini";
import { PasswordField, PortalPanel } from "./portal-panel";

export type Challenge = "enable" | "verify" | "reset" | "recover";

const enrollment = z.object({
  totpURI: z.string(),
  backupCodes: z.array(z.string()).check(z.minLength(1)),
});

function CopyButton({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 3500);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <div className="copy-control">
      <Button
        variant="link"
        type="button"
        className="security-link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setStatus("copied");
          } catch {
            setStatus("failed");
          }
        }}
      >
        {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span aria-live="polite">
          {status === "copied" ? "Copiado" : label}
        </span>
      </Button>
      {status === "failed" && (
        <Alert variant="destructive">
          Selecciona el texto y cópialo manualmente.
        </Alert>
      )}
    </div>
  );
}

// Keep the QR grid aligned to whole pixels as account names change its size.
function sizeQr(svg: SVGSVGElement | null) {
  if (!svg) return;
  const cells = svg.viewBox.baseVal.width;
  svg.style.width = cells * Math.max(1, Math.round(228 / cells)) + "px";
}

function ConnectAuthenticator({
  uri,
  secret,
}: {
  uri: string;
  secret: string;
}) {
  const [manual, setManual] = useState(false);
  return (
    <>
      <p aria-live="polite">
        {manual
          ? "En tu app de autenticación, agrega una cuenta con esta clave y elige la opción basada en tiempo."
          : "Abre Google Authenticator o tu app de autenticación, agrega una cuenta y escanea este código."}
      </p>
      {manual ? (
        <div className="manual-key">
          <code>{secret}</code>
          <CopyButton value={secret} label="Copiar clave" />
        </div>
      ) : (
        <QRCodeSVG
          ref={sizeQr}
          role="img"
          aria-label="Código QR para vincular tu autenticador"
          className="setup-qr"
          value={uri}
          size={228}
          marginSize={4}
          level="M"
        />
      )}
      <Button
        variant="link"
        type="button"
        className="security-link method"
        onClick={() => setManual(!manual)}
      >
        {manual ? <QrCode aria-hidden /> : <KeyRound aria-hidden />}
        {manual ? "Usar el código QR" : "Usar una clave en este teléfono"}
      </Button>
    </>
  );
}

const screens = {
  enable: {
    title: "Protege tu cuenta",
    help: "Confirma tu contraseña del portal para activar la verificación en dos pasos. Luego vincularás tu app de autenticación.",
    action: "Continuar",
    endpoint: "two-factor/enable",
  },
  verify: {
    title: "Verifica tu acceso",
    help: "Ingresa el código de 6 dígitos que aparece en tu app de autenticación para Dojang Core.",
    action: "Verificar código",
    endpoint: "two-factor/verify-totp",
  },
  backup: {
    title: "Usa un código de recuperación",
    help: "Ingresa uno de los códigos que guardaste al activar la verificación en dos pasos. Solo puedes usarlo una vez.",
    action: "Verificar código",
    endpoint: "two-factor/verify-backup-code",
  },
  reset: {
    title: "Nueva contraseña",
    help: "Elige una contraseña de al menos 12 caracteres para tu cuenta.",
    action: "Guardar contraseña",
    endpoint: "reset-password",
  },
  recover: {
    title: "Recupera tu acceso",
    help: "Ingresa el correo de tu cuenta para recibir un enlace de recuperación.",
    action: "Enviar enlace",
    endpoint: "request-password-reset",
  },
};

export function SecurityForm({
  mode,
  token,
}: {
  mode: Challenge;
  token?: string;
}) {
  const [challenge, setChallenge] = useState<keyof typeof screens>(mode);
  const [setup, setSetup] = useState<
    z.infer<typeof enrollment> & { secret: string }
  >();
  const [codes, setCodes] = useState<string[]>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = mode === "enable" ? (codes ? 3 : setup ? 2 : 1) : 0;
  const screen = screens[challenge];

  useEffect(() => {
    heading.current?.focus();
  }, [step, challenge]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const res = await fetch("/auth/" + screen.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          challenge === "reset" ? { token, newPassword: data.password } : data,
        ),
      });
      if (!res.ok) {
        setError(
          res.status === 429
            ? "Demasiados intentos. Espera un minuto antes de volver a intentar."
            : challenge === "verify"
              ? "No se pudo verificar el código. Usa el código más reciente de tu app."
              : challenge === "enable"
                ? "No se pudo iniciar la configuración. Revisa tu contraseña del portal."
                : challenge === "backup"
                  ? "Revisa el código de recuperación o usa otro que no hayas utilizado."
                  : "No se pudo completar la solicitud. Revisa tus datos e inténtalo de nuevo.",
        );
        return;
      }
      if (challenge === "enable") {
        const details = enrollment.parse(await res.json());
        const uri = new URL(details.totpURI);
        const secret = uri.searchParams.get("secret");
        if (uri.protocol !== "otpauth:" || uri.hostname !== "totp" || !secret)
          throw Error();
        setSetup({ ...details, secret });
        setChallenge("verify");
      } else if (challenge === "verify" && setup) {
        setCodes(setup.backupCodes);
        setSetup(undefined);
      } else if (challenge === "recover") {
        setNotice("Si la cuenta existe, recibirás un correo con el enlace.");
      } else {
        location.replace("/");
      }
    } catch {
      setError(
        "No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const res = await fetch("/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) throw Error();
      location.replace("/");
    } catch {
      setError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
      setBusy(false);
    }
  }

  return (
    <main className="login security">
      <PortalPanel className={setup ? "connecting" : ""}>
        {step > 0 && (
          <div className="setup-progress">
            <span>Paso {step} de 3</span>
            <span aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= step ? "filled" : ""} />
              ))}
            </span>
          </div>
        )}
        <h1 tabIndex={-1} ref={heading}>
          {codes
            ? "Guarda tus códigos"
            : setup
              ? "Vincula tu autenticador"
              : screen.title}
        </h1>
        {codes ? (
          <>
            <p>
              La verificación en dos pasos ya está activa. Guarda estos códigos
              de recuperación en un lugar seguro por si pierdes tu teléfono.
              Cada código sirve una sola vez.
            </p>
            <div className="recovery-codes">
              {codes.map((code) => (
                <code key={code}>{code}</code>
              ))}
            </div>
            <CopyButton value={codes.join("\n")} label="Copiar códigos" />
            <Button
              className="w-full"
              type="button"

              onClick={() => location.replace("/")}
            >
              Ya guardé mis códigos <Check size={20} aria-hidden />
            </Button>
          </>
        ) : (
          <>
            {setup ? (
              <ConnectAuthenticator uri={setup.totpURI} secret={setup.secret} />
            ) : (
              <p>{screen.help}</p>
            )}
            <form key={challenge} onSubmit={submit}>
              {challenge === "verify" || challenge === "backup" ? (
                <Label>
                  {challenge === "backup"
                    ? "Código de recuperación"
                    : "Código de 6 dígitos de la app"}
                  <span className="field">
                    <ShieldCheck aria-hidden />
                    <Input
                      required
                      name="code"
                      autoComplete="one-time-code"
                      {...(challenge === "verify"
                        ? {
                            inputMode: "numeric",
                            pattern: "[0-9]{6}",
                            placeholder: "000 000",
                            className: "totp-input",
                            onInput: (e) => {
                              const input = e.currentTarget;
                              input.value = input.value
                                .replace(/\D/g, "")
                                .slice(0, 6);
                            },
                          }
                        : { placeholder: "Ingresa un código guardado" })}
                    />
                  </span>
                </Label>
              ) : challenge === "recover" ? (
                <Label>
                  Correo electrónico
                  <span className="field">
                    <Mail aria-hidden />
                    <Input
                      required
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="nombre@ejemplo.com"
                    />
                  </span>
                </Label>
              ) : (
                <PasswordField
                  label={
                    challenge === "reset"
                      ? "Nueva contraseña"
                      : "Contraseña del portal"
                  }
                  reset={challenge === "reset"}
                />
              )}
              {error && <Alert variant="destructive">{error}</Alert>}
              {notice && <p role="status">{notice}</p>}
              <Button type="submit" busy={busy}>
                {busy ? "Procesando…" : screen.action}
                <ArrowRight size={20} aria-hidden />
              </Button>
            </form>
            {mode === "enable" ? (
              <Button
                variant="link"
                type="button"
                className="security-link exit"
                onClick={signOut}
                disabled={busy}
              >
                <LogOut aria-hidden /> Cerrar sesión
              </Button>
            ) : (
              <>
                {mode === "verify" && (
                  <Button
                    variant="link"
                    type="button"
                    className="security-link"
                    disabled={busy}
                    onClick={() => {
                      setError("");
                      setChallenge(
                        challenge === "verify" ? "backup" : "verify",
                      );
                    }}
                  >
                    {challenge === "verify"
                      ? "Usar un código de recuperación"
                      : "Usar mi autenticador"}
                  </Button>
                )}
                <ButtonLink className="security-link exit" href="/">
                  Volver al inicio
                </ButtonLink>
              </>
            )}
          </>
        )}
      </PortalPanel>
    </main>
  );
}
