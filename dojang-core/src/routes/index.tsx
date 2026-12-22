import { SecurityForm, type Challenge } from "../security-form";
import { PrivateLink } from "../private-link";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole } from "lucide-react";

export const Route = createFileRoute("/")({ component: Portal });

async function call(path: string, body?: object) {
  const res = await fetch(
    path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? "Correo o contraseña incorrectos."
        : res.status === 403
          ? "No tienes permiso para esta acción."
          : "No se pudo completar la solicitud. Inténtalo de nuevo.",
    );
  return res.json();
}

function Portal() {
  const [challenge, setChallenge] = useState<Challenge>();
  const [loggedIn, setLoggedIn] = useState<boolean>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const [visible, setVisible] = useState(false);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de conexión");
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    const session = await call("/auth/get-session");
    if (
      session?.user?.role?.split(",").includes("admin") &&
      !session.user.twoFactorEnabled
    )
      setChallenge("enable");
    setLoggedIn(Boolean(session?.user));
  }
  useEffect(() => {
    void run(refresh);
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    void run(async () => {
      const response = await call("/auth/sign-in/email", data);
      if (response.twoFactorRedirect) {
        setChallenge("verify");
        return;
      }
      await refresh();
    });
  }
  if (loggedIn !== undefined) {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get("reset"))
      return <SecurityForm mode="reset" token={hash.get("reset")!} />;
    if (hash.has("recover")) return <SecurityForm mode="recover" />;
    if (challenge) return <SecurityForm mode={challenge} />;
    const invite = hash.get("invite"),
      lesson = hash.get("class");
    if (invite)
      return <PrivateLink mode="invite" token={invite} signedIn={loggedIn} />;
    if (lesson && loggedIn)
      return <PrivateLink mode="class" token={lesson} signedIn={true} />;
  }
  if (loggedIn)
    return (
      <main>
        <h1 lang="en">Logged in</h1>
      </main>
    );
  const message = error && <p role="alert">{error}</p>;
  return (
    <main className={loggedIn === false ? "login" : ""}>
      <section>
        <div className="panel">
          <img
            className="logo"
            src="/ji-do-kwan.png"
            alt="Ji Do Kwan Taekwondo · Ciudad El Doral"
            width="824"
            height="570"
          />
          <h1>Iniciar sesión</h1>
          <p>Accede al portal de tu academia.</p>
          <form onSubmit={submit}>
            <label>
              Correo electrónico
              <span className="field">
                <Mail aria-hidden="true" />
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nombre@ejemplo.com"
                  required
                />
              </span>
            </label>
            <label>
              Contraseña
              <span className="field">
                <LockKeyhole aria-hidden="true" />
                <input
                  type={visible ? "text" : "password"}
                  name="password"
                  placeholder="Ingresa tu contraseña"
                  autoComplete="current-password"
                  minLength={8}
                  maxLength={128}
                  required
                />
                <button
                  type="button"
                  aria-label={
                    visible ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            {message}
            <button className="primary" disabled={busy}>
              {busy ? "Conectando…" : "Ingresar"}
              <ArrowRight size={20} />
            </button>
          </form>
        </div>
        <footer>Ji Do Kwan · Ciudad El Doral</footer>
      </section>
    </main>
  );
}
