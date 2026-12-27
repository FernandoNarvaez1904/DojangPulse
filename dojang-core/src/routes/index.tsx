import { Button, ButtonLink } from "@/components/ui/button";
import { PortalLoading } from "../components/ui/loading";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { SecurityForm, type Challenge } from "../security-form";
import { PrivateLink } from "../private-link";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { PasswordField, PortalPanel } from "../portal-panel";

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
    const invite = hash.get("invite");
    if (invite) return <PrivateLink token={invite} signedIn={loggedIn} />;
  }
  const message = error && <Alert variant="destructive">{error}</Alert>;
  if (loggedIn) return <EnterPortal />;
  return (
    <main className={loggedIn === false ? "login" : ""}>
      <PortalPanel>
        <h1>Iniciar sesión</h1>
        <p>Accede al portal de tu academia.</p>
        <form onSubmit={submit}>
          <Label>
            Correo electrónico
            <span className="field">
              <Mail aria-hidden="true" />
              <Input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nombre@ejemplo.com"
                required
              />
            </span>
          </Label>
          <PasswordField />
          {message}
          <Button type="submit" busy={busy}>
            Ingresar
            <ArrowRight size={20} />
          </Button>
        </form>
        <ButtonLink
          className="security-link"
          href="/#recover"
          onClick={(e) => {
            e.preventDefault();
            location.hash = "recover";
            location.reload();
          }}
        >
          ¿Olvidaste tu contraseña?
        </ButtonLink>
      </PortalPanel>
    </main>
  );
}

function EnterPortal() {
  useEffect(() => {
    location.replace("/portal");
  }, []);
  return <PortalLoading />;
}
