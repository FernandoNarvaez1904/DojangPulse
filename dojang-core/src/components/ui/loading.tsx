import { useState, useEffect, type ReactNode } from "react";
import type { Page } from "../../lib/navigation";
import { Skeleton } from "./skeleton";

// Mount the timer only for a pending region. A completed request unmounts it.
export function Delayed({
  children,
  reserve = null,
}: {
  children: ReactNode;
  reserve?: ReactNode;
}) {
  const [visible, show] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => show(true), 200);
    return () => clearTimeout(timer);
  }, []);
  return visible ? children : reserve;
}

export type Shape =
  | "rows"
  | "directory"
  | "people"
  | "record"
  | "summary"
  | "fields"
  | "settings"
  | "card"
  | "agenda"
  | "roster"
  | "ledger"
  | "balance"
  | "chart"
  | "exam"
  | "home"
  | "belt"
  | "select"
  | "scanner"
  | "connection";
function Lines({ index = 0 }: { index?: number }) {
  return (
    <div className="grid flex-1 gap-2">
      <Skeleton
        className="h-4"
        style={{ width: ["58%", "72%", "50%"][index % 3] }}
      />
      <Skeleton className="h-3 w-4/5" />
    </div>
  );
}
function Rows({ shape, count }: { shape: Shape; count: number }) {
  const person = ["directory", "roster", "people"].includes(shape);
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div className="line" key={i}>
          {person && <Skeleton className="size-[38px] shrink-0 rounded-full" />}
          {shape === "belt" && <Skeleton className="h-4 w-12" />}
          {shape === "agenda" && <Skeleton className="h-5 w-14" />}
          {shape === "settings" || shape === "balance" ? (
            <>
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="ml-auto h-4 w-1/4" />
            </>
          ) : (
            <Lines index={i} />
          )}

          {shape === "roster" && (
            <div className="flex gap-1">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="size-9" />
              ))}
            </div>
          )}
          {shape === "ledger" && <Skeleton className="h-5 w-20" />}
          {(shape === "directory" || shape === "people") && (
            <Skeleton className="size-3" />
          )}
        </div>
      ))}
    </>
  );
}
function Layout({ shape, count }: { shape: Shape; count: number }) {
  switch (shape) {
    case "scanner":
      return (
        <div className="stack">
          <Skeleton className="w-full h-[43dvh]" />
          <Skeleton className="w-4/5 h-5" />
          <Layout shape="fields" count={1} />
        </div>
      );
    case "select":
      return <Skeleton className="h-12 w-full" />;
    case "connection":
      return <Skeleton className="h-5 w-2/3 my-3" />;
    case "fields":
      return (
        <div className="edit">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="grid gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-12" />
            </div>
          ))}
          <Skeleton className="h-12" />
        </div>
      );
    case "settings":
      return (
        <div className="reading">
          <Rows shape={shape} count={12} />
          <Skeleton className="mt-5 h-12 w-48" />
        </div>
      );
    case "record":
    case "summary":
      return (
        <div className={shape === "record" ? "student-file" : "detail"}>
          <div className={shape === "record" ? "file-summary" : ""}>
            <div className="record-name">
              <Skeleton className="size-16 rounded-full" />
              <Lines />
            </div>
            <Rows shape="balance" count={3} />
            <div className="stack">
              <Skeleton className="h-12 flex-auto" />
              <Skeleton className="h-12 flex-auto" />
            </div>
          </div>
          {shape === "record" && (
            <div className="file-grid">
              {[4, 3, 3, 2].map((n, i) => (
                <section key={i}>
                  <Skeleton className="h-5 w-36 mb-3" />
                  <Rows shape="balance" count={n} />
                </section>
              ))}
            </div>
          )}
        </div>
      );
    case "card":
      return (
        <div className="stack digital-pass">
          <div className="pass">
            <div className="pass-title w-4/5">
              <Skeleton className="size-14" />
              <Lines />
            </div>
            <Skeleton className="symbol aspect-square" />
            <Skeleton className="h-[54px] w-full max-w-[300px]" />
            <Skeleton className="w-32 h-5" />
          </div>
          <Skeleton className="h-12" />
        </div>
      );
    case "chart":
      return (
        <div
          className="py-10"
          style={{ height: Math.max(210, count * 46 + 80) }}
        >
          {Array.from({ length: count }, (_, i) => (
            <div className="flex items-center gap-3 h-[46px]" key={i}>
              <Skeleton className="w-24 h-4" />
              <Skeleton
                className="h-7"
                style={{ width: ["38%", "52%", "43%"][i % 3] }}
              />
            </div>
          ))}
        </div>
      );
    case "home":
      return (
        <div className="split family">
          <div className="stack">
            <Skeleton className="hero bg-border!" />
            <Skeleton className="h-12" />
          </div>
          <div>
            <Rows shape="rows" count={4} />
          </div>
        </div>
      );
    case "exam":
      return (
        <>
          <Skeleton className="w-2/3 h-7 mb-5" />
          <div className="split">
            <div>
              <Rows shape="rows" count={4} />
            </div>
            <div>
              <Rows shape="rows" count={4} />
            </div>
          </div>
        </>
      );
    case "roster":
      return (
        <div className="split roster-view">
          <div>
            <Skeleton className="h-16 mb-4" />
            <Skeleton className="h-12 mb-4" />
          </div>
          <div>
            <Rows shape={shape} count={count} />
          </div>
        </div>
      );
    case "directory":
      return (
        <>
          <div className="lg:hidden">
            <Rows shape={shape} count={count} />
          </div>
          <div className="scroll-table hidden lg:block">
            {Array.from({ length: count + 1 }, (_, index) => (
              <div
                key={index}
                className={
                  "grid grid-cols-[210fr_146fr_148fr_145fr] items-center border-b border-border px-3 " +
                  (index ? "h-[60px]" : "h-11 bg-muted")
                }
              >
                <div className="flex items-center gap-3">
                  {index > 0 && (
                    <Skeleton className="size-[38px] rounded-full" />
                  )}
                  <Skeleton className={index ? "h-4 w-1/2" : "h-4 w-16"} />
                </div>
                <Skeleton className={index ? "h-4 w-3/5" : "h-4 w-14"} />
                <div className="flex items-center gap-2">
                  {index > 0 && <Skeleton className="h-3 w-8" />}
                  <Skeleton className={index ? "h-4 w-2/5" : "h-4 w-12"} />
                </div>
                <Skeleton className={index ? "h-4 w-3/5" : "h-4 w-14"} />
              </div>
            ))}
          </div>
        </>
      );
    default:
      return (
        <>
          <Rows shape={shape} count={count} />
        </>
      );
  }
}

type PlaceholderProps = { shape?: Shape; count?: number };
export function Loading(props: PlaceholderProps) {
  return (
    <Delayed
      reserve={
        props.shape === "select" ? <div className="h-12" aria-hidden /> : null
      }
    >
      <Placeholder {...props} />
    </Delayed>
  );
}
function Placeholder({ shape = "rows", count }: PlaceholderProps) {
  return (
    <div
      role="status"
      aria-label="Cargando"
      data-loading={shape}
      className="w-full min-w-0"
    >
      <div aria-hidden="true">
        <Layout
          shape={shape}
          count={
            count ?? (shape === "balance" ? 1 : shape === "directory" ? 3 : 2)
          }
        />
      </div>
    </div>
  );
}
const shapes: Partial<Record<Page, Shape>> = {
  alumnos: "directory",
  expediente: "record",
  clases: "agenda",
  escanear: "agenda",
  horario: "agenda",
  hoy: "home",
  carne: "card",
  pagos: "ledger",
  cobros: "ledger",
  ajustes: "settings",
  grados: "belt",
  instructores: "people",
  familia: "people",
  cuentas: "people",
  informes: "people",
};
export function PageLoading({ page, id }: { page: Page; id?: string }) {
  const shape =
    page === "clases" && id
      ? "roster"
      : page === "exam" && id
        ? "exam"
        : (shapes[page] ?? "rows");
  return (
    <Delayed key={page}>
      <div className="w-full" data-pending-page={page}>
        {page !== "hoy" && (
          <div className="heading">
            <Skeleton className="h-6 w-32" />
            {[
              "alumnos",
              "clases",
              "exam",
              "grupos",
              "familia",
              "instructores",
            ].includes(page) && <Skeleton className="h-12 w-36" />}
          </div>
        )}
        {["alumnos", "cobros", "pagos", "clases", "informes", "exam"].includes(
          page,
        ) &&
          shape !== "roster" &&
          shape !== "exam" && (
            <div className="toolbar">
              <Skeleton className="h-12 flex-1" />
              <Skeleton className="size-12" />
            </div>
          )}
        <Placeholder shape={shape} />
      </div>
    </Delayed>
  );
}
export function PortalLoading() {
  return (
    <Delayed>
      <main className="workspace mx-auto w-full max-w-[1600px] px-4 lg:px-10">
        <div className="flex h-[74px] items-center gap-4 border-b border-border">
          <Skeleton className="w-16 h-10" />
          <Skeleton className="w-32 h-5" />
          <Skeleton className="ml-auto rounded-full size-10" />
        </div>
        <div
          className="mt-6 grid gap-5"
          role="status"
          aria-label="Cargando el portal"
        >
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-12" />
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 py-3">
              <Skeleton className="size-10 rounded-full" />
              <Lines index={i} />
            </div>
          ))}
        </div>
      </main>
    </Delayed>
  );
}
