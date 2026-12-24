import { useState, type ReactNode } from "react";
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
      <div className="panel">
        <img
          className="logo"
          src="/ji-do-kwan.png"
          alt="Ji Do Kwan Taekwondo · Ciudad El Doral"
          width="824"
          height="570"
        />
        {children}
      </div>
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
  const [visible, setVisible] = useState(false);
  return (
    <label>
      {label}
      <span className="field">
        <LockKeyhole aria-hidden="true" />
        <input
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
        <button
          type="button"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}
