import { useState, useEffect } from "react";
import { FileDown, LogOut, Search } from "lucide-react";
import { z } from "zod";
import { PortalPanel } from "./portal-panel";

const permissions = z.object({ operations: z.array(z.string()) });
const roster = z.object({
  items: z.array(
    z.object({
      studentId: z.string().regex(/^JDK-[0-9A-HJKMNP-TV-Z]{8}$/),
      firstName: z.string(),
      lastName: z.string(),
    }),
  ),
  nextCursor: z.string().nullable(),
});

async function rpc(path: string, json: object, signal: AbortSignal) {
  const response = await fetch("/rpc/v1/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ json }),
    signal,
  });
  if (!response.ok) throw new Error();
  return (await response.json()).json;
}

export function StudentCards() {
  const [access, setAccess] = useState<"office" | "family" | "none">();
  const [query, setQuery] = useState("");
  const [list, setList] = useState<z.output<typeof roster>>();
  const [selected, setSelected] = useState("");
  const [format, setFormat] = useState("card");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const { operations } = permissions.parse(
        await rpc("me/getPermissions", {}, signal),
      );
      if (signal.aborted) return;
      if (!operations.includes("identification.getStudentCard"))
        return setAccess("none");
      setAccess(operations.includes("students.list") ? "office" : "family");
    }
    load().catch(() => {
      if (!signal.aborted)
        setError("No se pudo comprobar el acceso. Recarga la página.");
    });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!access || access === "none") return;
    const controller = new AbortController();
    const { signal } = controller;
    async function search() {
      const office = access === "office";
      const result = roster.parse(
        await rpc(
          office ? "students/list" : "me/getStudents",
          office
            ? { limit: 25, sortBy: "name", search: query.trim() || undefined }
            : {},
          signal,
        ),
      );
      if (signal.aborted) return;
      setList(result);
      setSelected(
        result.items.length === 1 ? (result.items[0]?.studentId ?? "") : "",
      );
    }
    const timer = setTimeout(
      () => {
        search().catch(() => {
          if (!signal.aborted)
            setError("No se pudo cargar la lista. Recarga la página.");
        });
      },
      query ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [access, query]);
  async function signOut() {
    try {
      const response = await fetch("/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      location.replace("/");
    } catch {
      setError("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
  }
  const student = list?.items.find((s) => s.studentId === selected);
  return (
    <main>
      <PortalPanel className="cards">
        {access === "none" ? (
          <h1 lang="en">Logged in</h1>
        ) : (
          <>
            <h1>Carné de estudiante</h1>
            <p>Descarga el PDF con el frente y el reverso.</p>
            <div className="card-fields">
              {access === "office" && (
                <label>
                  Buscar estudiante
                  <span className="field">
                    <Search size={18} aria-hidden="true" />
                    <input
                      type="search"
                      placeholder="Nombre o ID"
                      value={query}
                      maxLength={200}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setList(undefined);
                        setSelected("");
                        setError("");
                      }}
                    />
                  </span>
                </label>
              )}
              {!list && !error && <span role="status">Cargando…</span>}
              {list &&
                (!list.items.length ? (
                  <span role="status">
                    {access === "family"
                      ? "No hay estudiantes vinculados a tu cuenta."
                      : query
                        ? "No se encontraron estudiantes."
                        : "Aún no hay estudiantes inscritos."}
                  </span>
                ) : (
                  <>
                    <label>
                      Estudiante
                      <select
                        value={selected}
                        onChange={(e) => setSelected(e.target.value)}
                      >
                        <option value="" disabled>
                          Selecciona un estudiante
                        </option>
                        {list.items.map((s) => (
                          <option key={s.studentId} value={s.studentId}>
                            {s.firstName} {s.lastName} · {s.studentId}
                          </option>
                        ))}
                      </select>
                    </label>
                    {student && (
                      <div className="card-selection">
                        {student.firstName} {student.lastName}
                        <strong>{student.studentId}</strong>
                      </div>
                    )}
                    {list.nextCursor && access === "office" && (
                      <span>
                        Busca por nombre o ID para ver más resultados.
                      </span>
                    )}
                    <label>
                      Formato de impresión
                      <select
                        value={format}
                        onChange={(e) => setFormat(e.target.value)}
                      >
                        <option value="card">Carné · 85,60 × 53,98 mm</option>
                        <option value="bleed">
                          Imprenta · 3 mm de sangrado
                        </option>
                        <option value="letter">Carta · Marcas de corte</option>
                        <option value="a4">A4 · Marcas de corte</option>
                      </select>
                    </label>
                    {(format === "letter" || format === "a4") && (
                      <span>
                        Imprime al 100 % a doble cara y voltea por el borde
                        largo.
                      </span>
                    )}
                    {student ? (
                      <a
                        className="primary"
                        href={"/files/card/" + selected + "?format=" + format}
                        download
                      >
                        <FileDown size={20} aria-hidden="true" />
                        Descargar carné
                      </a>
                    ) : (
                      <button className="primary" disabled>
                        Descargar carné
                      </button>
                    )}
                  </>
                ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="card-signout" onClick={signOut}>
          <LogOut size={16} aria-hidden="true" />
          Cerrar sesión
        </button>
      </PortalPanel>
    </main>
  );
}
