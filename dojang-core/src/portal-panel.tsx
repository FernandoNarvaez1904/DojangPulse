import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

export function PortalPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <Card className="panel ring-0">
        <img
          className="logo"
          src="/ji-do-kwan.png"
          alt="Ji Do Kwan Taekwondo · Ciudad El Doral"
          width="824"
          height="570"
        />
        {children}
      </Card>
      <footer>Ji Do Kwan · Ciudad El Doral</footer>
    </section>
  );
}

export function PasswordField({
  label = "Contraseña",
  reset = false,
}: {
  label?: string;
  reset?: boolean;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <span className="field">
        <LockKeyhole aria-hidden="true" />
        <Input
          id={id}
          type={visible ? "text" : "password"}
          name="password"
          placeholder={
            reset ? "Al menos 12 caracteres" : "Ingresa tu contraseña"
          }
          autoComplete={reset ? "new-password" : "current-password"}
          minLength={reset ? 12 : 8}
          maxLength={128}
          required
        />
        <Button
          variant="ghost"
          size="icon"
          type="button"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </span>
    </div>
  );
}
