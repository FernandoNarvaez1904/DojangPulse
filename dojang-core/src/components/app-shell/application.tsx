import { PoomsaeLibrary } from "../../modules/poomsae-library";
import { Library, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { useLayoutEffect, useRef, useState, useEffect } from "react";
import {
  hydrate,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { PortalLoading } from "../ui/loading";
import { Toaster } from "@/components/ui/sonner";
import { z } from "zod";
import {
  History,
  CalendarMinus,
  CalendarDays,
  BookOpen,
  Users,
  Home,
  Ellipsis,
  ScanLine,
  Medal,
  IdCard,
  ChartNoAxesCombined,
  LogOut,
  ArrowRightLeft,
  ChevronDown,
  Settings,
  ClipboardCheck,
  ShieldCheck,
  CalendarClock,
  Award,
  ContactRound,
  ChartColumn,
} from "lucide-react";
import { preparePage } from "../../client/prepare-page";
import { rpc, api, createCache, UserError } from "../../client/client";
import {
  portals,
  titles,
  tabs,
  extra,
  availablePortals,
  accessibleStudent,
  ViewContext,
  type Portal,
  type Page,
  type Destination,
} from "../../lib/navigation";
import { formats } from "../../lib/format";
import { Avatar, Modal, Row, Heading, State, Empty } from "../ui/common";
import Classes, { AbsenceRequests } from "../../modules/classes";
import Family, { StudentChooser } from "../../modules/family";
import Students from "../../modules/students";
import Academy from "../../modules/academy";
import Exams from "../../modules/exams";
import Management from "../../modules/management";
const icons = {
  hoy: Home,
  alumnos: Users,
  expediente: IdCard,
  clases: CalendarDays,
  ausencias: CalendarMinus,
  historial: History,
  mas: Ellipsis,
  escanear: ScanLine,
  exam: Medal,
  horario: CalendarDays,
  carne: IdCard,
  poomsae: Library,
  golpes: Target,
  progreso: ChartNoAxesCombined,
  asistencia: ClipboardCheck,
  grupos: Users,
  turnos: CalendarClock,
  grados: BookOpen,
  insignias: Award,
  informes: ChartColumn,
  cuentas: ShieldCheck,
  ajustes: Settings,
  familia: ContactRound,
};
const needs: Partial<Record<Page, string>> = {
  alumnos: "students.list",
  ausencias: "attendance.listAbsences",
  historial: "me.getHistory",
  escanear: "attendance.scanStudentId",
  carne: "identification.getStudentCard",
  horario: "me.getSchedule",
  asistencia: "me.getAttendance",
  progreso: "me.getProgress",
  grupos: "groups.list",
  turnos: "schedules.list",
  grados: "ranks.list",
  insignias: "milestones.list",
  informes: "reports.attendance",
  cuentas: "accounts.list",
  ajustes: "settings.get",
  familia: "contacts.list",
};
type ShellProps = {
  initial?: Awaited<
    ReturnType<typeof import("../../server/portal.server").loadPortal>
  >;
  search: Destination;
  navigate: (next: Destination) => void;
};
const sessionSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    image: z.string().nullish(),
    role: z.string().nullish(),
    twoFactorEnabled: z.boolean().optional(),
  }),
  session: z.object({ id: z.string() }),
});
type Session = z.infer<typeof sessionSchema>;
type AuthProps = ShellProps & { session: Session };
function currentRole(id: string) {
  const selected = sessionStorage.getItem("view:" + id);
  return selected === "family"
    ? selected
    : availablePortals([selected ?? ""])[0];
}
async function getSession() {
  const res = await fetch("/auth/get-session", { cache: "no-store" });
  if (!res.ok) throw new UserError("No se pudo verificar tu sesión.");
  const data = sessionSchema.safeParse(await res.json());
  if (
    !data.success ||
    (data.data.user.role?.split(",").includes("admin") &&
      !data.data.user.twoFactorEnabled)
  ) {
    location.replace("/");
    return null;
  }
  return data.data;
}
export function Application(props: ShellProps) {
  const [client] = useState(createCache);
  return (
    <QueryClientProvider client={client}>
      <SessionGate {...props} />
      <Toaster />
    </QueryClientProvider>
  );
}
function SessionGate(props: ShellProps) {
  const q = useQuery({
    queryKey: ["session"],
    queryFn: getSession,
    initialData: props.initial?.session,
    refetchOnMount: !props.initial,
    staleTime: 0,
  });
  if (q.isPending) return <PortalLoading />;
  if (!q.data || q.error)
    return (
      <main className="workspace gate">
        <State query={q} />
      </main>
    );
  return <AccountScope key={q.data.session.id} {...props} session={q.data} />;
}
function AccountScope(props: AuthProps) {
  const [client] = useState(() => {
    const cache = createCache();
    const seed = props.initial;
    if (seed && seed.session.session.id === props.session.session.id) {
      cache.setQueryData(
        api.me.getPermissions.queryOptions({ input: {} }).queryKey,
        seed.access,
      );
      if (seed.school)
        cache.setQueryData(
          api.me.getPortalContext.queryOptions({ input: {} }).queryKey,
          seed.school,
        );
      if (seed.linked)
        cache.setQueryData(
          api.me.getStudents.queryOptions({ input: {} }).queryKey,
          seed.linked,
        );
      hydrate(cache, JSON.parse(seed.queries));
    }
    return cache;
  });
  useEffect(() => () => client.clear(), [client]);
  return (
    <QueryClientProvider client={client}>
      <Account {...props} />
    </QueryClientProvider>
  );
}
function Account(props: AuthProps) {
  const client = useQueryClient(),
    {
      session: { id },
      user,
    } = props.session;
  const [chosen, choose] = useState<Portal | undefined>();
  const [menu, setMenu] = useState(false),
    [logoutError, setLogoutError] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);
  const [online, setOnline] = useState(true),
    [wide, setWide] = useState(false);
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    const media = matchMedia("(min-width: 1024px)"),
      change = () => setWide(media.matches);
    connection();
    change();
    choose(currentRole(id));
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    addEventListener("pageshow", restore);
    addEventListener("online", connection);
    addEventListener("offline", connection);
    media.addEventListener("change", change);
    return () => {
      removeEventListener("pageshow", restore);
      removeEventListener("online", connection);
      removeEventListener("offline", connection);
      media.removeEventListener("change", change);
    };
  }, [id]);
  const access = useQuery({
    ...api.me.getPermissions.queryOptions({ input: {} }),
    staleTime: 0,
    refetchOnMount: !props.initial,
  });
  const allowed = availablePortals(access.data?.roles ?? []);
  const role =
    allowed.length === 1
      ? allowed[0]
      : chosen && allowed.includes(chosen)
        ? chosen
        : undefined;
  const can = (op: string) => !!access.data?.operations.includes(op);
  const context = useQuery({
    ...api.me.getPortalContext.queryOptions({ input: {} }),
    enabled: !!role && can("me.getPortalContext"),
    staleTime: 300000,
  });
  const [familyId, selectStudent] = useState("");
  const linked = useQuery({
    ...api.me.getStudents.queryOptions({ input: {} }),
    enabled: role === "family" && can("me.getStudents"),
  });
  const [now, setNow] = useState(() => props.initial?.now ?? Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);
  async function logout() {
    try {
      const res = await fetch("/auth/sign-out", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      if (!res.ok) throw Error();
      sessionStorage.removeItem("view:" + id);
      client.clear();
      location.replace("/");
    } catch {
      setLogoutError(true);
    }
  }
  function switchRole(next: Portal) {
    sessionStorage.setItem("view:" + id, next);
    setMenu(false);
    selectStudent("");
    choose(next);
    props.navigate({});
    client.removeQueries({ predicate: (q) => !q.isActive() });
    void client.invalidateQueries({ refetchType: "none" });
  }
  const exit = (
    <>
      <Button
        variant="outline"
        className="w-full"
        onClick={() => void logout()}
      >
        <LogOut size={17} />
        Cerrar sesión
      </Button>
      {logoutError && (
        <Alert variant="destructive">No se pudo cerrar la sesión.</Alert>
      )}
    </>
  );
  const choices = allowed.map((r) => (
    <Row key={r} title={portals[r]} onClick={() => switchRole(r)} />
  ));
  if (
    access.isPending ||
    (role && can("me.getPortalContext") && context.isPending)
  )
    return <PortalLoading />;
  if (!role || !context.data || access.error || context.error)
    return (
      <main className="workspace gate">
        <div className="chooser">
          <img width="106" src="/ji-do-kwan.png" alt="Ji Do Kwan" />
          <State query={access} />
          {access.data &&
            !access.error &&
            (!role ? (
              allowed.length ? (
                <>
                  <h1>¿Cómo quieres ingresar?</h1>
                  {choices}
                </>
              ) : (
                <Empty>Tu cuenta aún no tiene un rol asignado.</Empty>
              )
            ) : can("me.getPortalContext") ? (
              <State query={context} />
            ) : (
              <Empty>
                Consulta con la administración para habilitar tu acceso.
              </Empty>
            ))}
          {exit}
        </div>
      </main>
    );
  const family = role === "family";
  const school = context.data,
    fmt = formats(school, now);
  function available(p: Page) {
    if (p === "insignias" && family) return can("milestones.listBadges");
    const op =
      p === "clases"
        ? "classes.list"
        : p === "exam"
          ? family
            ? "me.getExaminations"
            : "examinations.list"
          : needs[p];
    return !op || can(op);
  }
  const nav = tabs[role].filter(available),
    more = extra[role].filter(available);
  const home = nav[0] ?? "mas";
  const legacyHome = props.search.page === "hoy" && !nav.includes("hoy");
  const page =
    legacyHome || (wide && props.search.page === "mas")
      ? home
      : (props.search.page ?? home);
  const sections = [
    {
      title: family ? "Mi entrenamiento" : "Academia",
      pages: more.filter(
        (p) => !["cuentas", "ajustes", "informes"].includes(p),
      ),
    },
    {
      title: "Administración",
      pages: more.filter((p) => ["cuentas", "ajustes", "informes"].includes(p)),
    },
  ];
  const activeTab = nav.findIndex(
    (p) =>
      p === page ||
      (p === "alumnos" && page === "expediente") ||
      (p === "mas" && more.includes(page)),
  );
  const students =
    family && can("me.getStudents")
      ? (linked.data?.items.filter(accessibleStudent) ?? [])
      : [];
  const picking =
    students.length > 1 && !students.some((s) => s.studentId === familyId);
  const prepare = (destination: Destination) => {
    if (!online || !role || !destination.page) return;

    const student =
      students?.find((s) => s.studentId === familyId) ??
      (students?.length === 1 ? students[0] : undefined);
    void preparePage({
      cache: client,
      rpc,
      role,
      can,
      destination,
      today: fmt.today,
      student,
    });
  };
  const intent = (target: Page) =>
    target === page ? undefined : () => prepare({ page: target });
  const go = (
    target: Page,
    id?: string,
    day?: string,
    returnClass?: string,
  ) => {
    const destination = { page: target, id, day, returnClass };
    if (target !== page || id !== props.search.id || day !== props.search.day) {
      prepare(destination);
      props.navigate(destination);
    }
    canvas.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  };
  function screen() {
    if (picking)
      return (
        <StudentChooser
          students={students}
          photos={can("students.get")}
          select={(studentId) => {
            selectStudent(studentId);
            if (page !== "poomsae" && page !== "golpes") go(home);
            canvas.current?.scrollTo(0, 0);
            window.scrollTo(0, 0);
          }}
        />
      );
    if (
      page === "expediente" &&
      role === "admin" &&
      props.search.id &&
      can("students.get")
    )
      return <Students />;
    if (!nav.includes(page) && !more.includes(page))
      return <Empty>Esta sección no está disponible en esta vista.</Empty>;
    if (page === "mas")
      return (
        <>
          <Heading title="Más" subtitle={portals[role!]} />
          <div className="menu-list">
            {more.map((p) => {
              const Icon = icons[p];
              return (
                <Row
                  key={p}
                  title={
                    <span className="inline-flex items-center gap-3">
                      <Icon size={20} />
                      {titles[p]}
                    </span>
                  }
                  onIntent={intent(p)}
                  onClick={() => go(p)}
                />
              );
            })}
          </div>
          {exit}
        </>
      );
    if (page === "poomsae" || page === "golpes") return <PoomsaeLibrary />;
    if (family) return <Family id={familyId} />;
    if (page === "ausencias") return <AbsenceRequests />;
    if (page === "alumnos") return <Students />;
    if (page === "exam") return <Exams />;

    if (["clases", "escanear"].includes(page)) return <Classes key={page} />;
    if (["informes", "cuentas", "ajustes"].includes(page))
      return <Management />;
    return <Academy key={page} />;
  }
  const accountMenu = menu && (
    <Modal title={user.name} close={() => setMenu(false)}>
      <p>
        {portals[role]} · {school.name}
      </p>
      {students.length > 1 && !picking && (
        <Row
          title="Cambiar estudiante"
          onClick={() => {
            setMenu(false);
            selectStudent("");
            go(home);
          }}
        />
      )}
      {allowed.length > 1 && (
        <>
          <h3 className="flex items-center gap-2">
            <ArrowRightLeft size={18} />
            Cambiar vista
          </h3>
          {choices}
        </>
      )}
      {exit}
    </Modal>
  );
  return (
    <ViewContext.Provider
      value={{
        role,
        school,
        fmt,
        can,
        online,
        wide,
        go,
        page,
        id: legacyHome ? undefined : props.search.id,
        day: legacyHome ? undefined : props.search.day,
        returnClass: props.search.returnClass,
      }}
    >
      <main className="workspace portal" key={role}>
        <header className="shell">
          <div className="shell-in">
            <Button
              variant="plain"
              className="brand"
              aria-label={`Ir a ${titles[home]}`}
              onClick={() => go(home)}
            >
              <img src="/ji-do-kwan.png" alt="Ji Do Kwan" />
            </Button>
            <div className="phone-title">
              <span>Ji Do Kwan</span>
              <strong>
                {page === "hoy" || page === "escanear"
                  ? titles[page]
                  : portals[role]}
              </strong>
              {page === "hoy" && (
                <small>
                  {fmt.date(fmt.today, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </small>
              )}
            </div>
            <nav
              aria-label="Principal"
              style={
                {
                  visibility: picking ? "hidden" : undefined,
                  "--tabs": nav.length,
                  "--current": activeTab,
                } as React.CSSProperties
              }
            >
              {activeTab >= 0 && (
                <span
                  className="tab-marker"
                  data-shortcut={more.includes(page)}
                  aria-hidden
                />
              )}
              {nav.map((p) => {
                const Icon = icons[p];
                return (
                  <Button
                    variant="plain"
                    key={p}
                    data-mobile={p === "mas" || undefined}
                    aria-current={
                      p === nav[activeTab] && !(wide && more.includes(page))
                        ? "page"
                        : undefined
                    }
                    onFocus={intent(p)}
                    onPointerEnter={intent(p)}
                    onTouchStart={intent(p)}
                    onClick={() => go(p)}
                  >
                    <Icon size={21} strokeWidth={1.85} />
                    {titles[p]}
                  </Button>
                );
              })}
              {sections.map(
                ({ title, pages }) =>
                  pages.length > 0 && (
                    <div className="shortcuts" key={title}>
                      <span>{title}</span>
                      {pages.map((p) => {
                        const Icon = icons[p];
                        return (
                          <Button
                            key={p}
                            variant="plain"
                            aria-current={page === p ? "page" : undefined}
                            onPointerEnter={intent(p)}
                            onFocus={intent(p)}
                            onClick={() => go(p)}
                          >
                            <Icon size={18} aria-hidden />
                            {titles[p]}
                          </Button>
                        );
                      })}
                    </div>
                  ),
              )}
            </nav>
            <Button
              variant="plain"
              className="profile"
              aria-haspopup="dialog"
              onClick={() => setMenu(true)}
            >
              <b className="sr-only">Mi cuenta</b>
              <Avatar profile name={user.name} image={user.image} />{" "}
              <span>{user.name}</span>
              <ChevronDown size={16} />
            </Button>
          </div>
        </header>
        {!online && (
          <Alert variant="destructive" className="offline">
            Sin conexión. Vuelve a conectarte para guardar cambios.
          </Alert>
        )}
        <div
          ref={canvas}
          className="canvas"
          data-page={page}
          data-tab={activeTab}
        >
          {page === "hoy" && (
            <div className="desk-title">
              <h1>Hoy</h1>
              <p>
                {fmt.date(fmt.today, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </p>
            </div>
          )}
          <PageBody page={page}>{screen()}</PageBody>
        </div>
        {accountMenu}
      </main>
    </ViewContext.Provider>
  );
}

// Keep the canvas and its controls mounted. A tab change moves only the incoming content.
function PageBody({
  page,
  children,
}: {
  page: Page;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(page);
  useLayoutEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    const content = ref.current;
    if (!content || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const movement = content.animate(
      [{ transform: "translateY(6px)" }, { transform: "translateY(0)" }],
      { duration: 190, easing: "cubic-bezier(.2,.78,.25,1)" },
    );
    return () => movement.cancel();
  }, [page]);
  return (
    <div ref={ref} className="page-body">
      {children}
    </div>
  );
}
