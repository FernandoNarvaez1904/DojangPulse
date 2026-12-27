import { useState } from "react";
export function PrivateLink({
  token,
  signedIn,
}: {
  token: string;
  signedIn: boolean;
}) {
  const [state, setState] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <section>
        <div className="panel">
          <h1>Activar acceso</h1>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (busy) return;
              setBusy(true);
              try {
                const input = Object.fromEntries(
                  new FormData(event.currentTarget),
                );
                const res = await fetch("/invite/accept", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ token, ...input }),
                });
                if (!res.ok) throw new Error();
                history.replaceState(null, "", "/");
                setState("Acceso activado. Inicia sesión.");
              } catch {
                setState(
                  "No se pudo completar la solicitud. Verifica tu cuenta y el enlace.",
                );
                setBusy(false);
              }
            }}
          >
            {!signedIn && (
              <>
                <label>
                  Nombre
                  <input required name="name" maxLength={100} />
                </label>
                <label>
                  Contraseña
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    name="password"
                    minLength={12}
                    maxLength={128}
                  />
                </label>
                <p>
                  Si ya tienes cuenta, <a href="/">inicia sesión</a> y vuelve a
                  abrir el enlace.
                </p>
              </>
            )}
            <button disabled={busy}>Aceptar invitación</button>
            {state && (
              <p role="status">
                {state} <a href="/">Volver</a>
              </p>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
