import { useState } from "react";
export type Challenge = "enable" | "verify" | "reset" | "recover";
export function SecurityForm({
  mode,
  token,
}: {
  mode: Challenge;
  token?: string;
}) {
  const [challenge, setChallenge] = useState(mode);
  const [details, setDetails] = useState<{
    totpURI: string;
    backupCodes: string[];
  }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const titles = {
    enable: "Configura tu autenticador",
    verify: "Verifica tu acceso",
    reset: "Nueva contraseña",
    recover: "Recupera tu acceso",
  };
  return (
    <main className="login">
      <section>
        <div className="panel">
          <h1>{titles[challenge]}</h1>
          {details && (
            <div style={{ overflowWrap: "anywhere" }}>
              <p>Agrega esta clave a tu aplicación de autenticación</p>
              <code>{new URL(details.totpURI).searchParams.get("secret")}</code>
              <p>Guarda estos códigos de recuperación en un lugar seguro</p>
              <code>{details.backupCodes.join(" ")}</code>
            </div>
          )}
          <form
            key={challenge}
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              const data = Object.fromEntries(new FormData(e.currentTarget));
              const endpoint = {
                enable: "two-factor/enable",
                verify: "two-factor/verify-totp",
                reset: "reset-password",
                recover: "request-password-reset",
              }[challenge];
              try {
                const res = await fetch("/auth/" + endpoint, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(
                    challenge === "reset"
                      ? { token, newPassword: data.password }
                      : data,
                  ),
                });
                if (!res.ok) throw Error();
                if (challenge === "enable") {
                  setDetails(await res.json());
                  setChallenge("verify");
                  setError("");
                } else if (challenge === "recover") {
                  setError("Si la cuenta existe, recibirás un correo.");
                } else {
                  location.replace("/");
                }
              } catch {
                setError(
                  "No se pudo completar la solicitud. Verifica tus datos.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {challenge === "verify" ? (
              <label>
                Código de autenticación
                <input
                  required
                  name="code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                />
              </label>
            ) : challenge === "recover" ? (
              <label>
                Correo
                <input required name="email" type="email" />
              </label>
            ) : (
              <label>
                Contraseña
                <input
                  required
                  name="password"
                  type="password"
                  minLength={challenge === "reset" ? 12 : 1}
                  autoComplete={
                    challenge === "reset" ? "new-password" : "current-password"
                  }
                />
              </label>
            )}
            <button disabled={busy}>Continuar</button>
            {error && <p role="alert">{error}</p>}
            <a href="/">Volver</a>
          </form>
        </div>
      </section>
    </main>
  );
}
