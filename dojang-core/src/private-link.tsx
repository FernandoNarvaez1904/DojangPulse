import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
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
        <Card className="panel ring-0">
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
                <Label>
                  Nombre
                  <Input required name="name" maxLength={100} />
                </Label>
                <Label>
                  Contraseña
                  <Input
                    required
                    type="password"
                    autoComplete="new-password"
                    name="password"
                    minLength={12}
                    maxLength={128}
                  />
                </Label>
                <p>
                  Si ya tienes cuenta,{" "}
                  <ButtonLink className="inline min-h-0 underline" href="/">
                    inicia sesión
                  </ButtonLink>{" "}
                  y vuelve a abrir el enlace.
                </p>
              </>
            )}
            <Button type="submit" busy={busy}>
              Aceptar invitación
            </Button>
            {state && (
              <p role="status">
                {state} <ButtonLink href="/">Volver</ButtonLink>
              </p>
            )}
          </form>
        </Card>
      </section>
    </main>
  );
}
