import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { lazy, Suspense, useRef, useState, useEffect } from "react";
import {
  hydrate,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { PortalLoading, Delayed } from "../ui/loading";
import { Toaster } from "@/components/ui/sonner";
import { z } from "zod";
import {
  CalendarDays,
  BookOpen,
  Users,
  Home,
  Wallet,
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
  UserRound,
  ContactRound,
  BriefcaseBusiness,
  ChartColumn,
} from "lucide-react";
import { preparePage } from "../../client/prepare-page";
import { rpc, api, createCache, UserError } from "../../client/client";
import {
  roles,
  titles,
  tabs,
  extra,
  isRole,
  ViewContext,
  type Role,
  type Page,
  type Destination,
} from "../../lib/navigation";
import { formats } from "../../lib/format";
import { Avatar, Modal, Row, Heading, State, Empty } from "../ui/common";
const modules = {
  classes: () => import("../../modules/classes"),
  family: () => import("../../modules/family"),
  students: () => import("../../modules/students"),
  billing: () => import("../../modules/billing"),
  academy: () => import("../../modules/academy"),
  exams: () => import("../../modules/exams"),
  management: () => import("../../modules/management"),
};
const Coach = lazy(modules.classes);
const Family = lazy(modules.family);
const Students = lazy(modules.students);
const Billing = lazy(modules.billing);
const Academy = lazy(modules.academy);
const Exams = lazy(modules.exams);
const Management = lazy(modules.management);
const icons = {
  hoy: Home,
  alumnos: Users,
  expediente: IdCard,
  clases: CalendarDays,
  cobros: Wallet,
  mas: Ellipsis,
  escanear: ScanLine,
  exam: Medal,
  horario: CalendarDays,
  carne: IdCard,
  progreso: ChartNoAxesCombined,
  pagos: Wallet,
  asistencia: ClipboardCheck,
  grupos: Users,
  instructores: UserRound,
  turnos: CalendarClock,
  grados: BookOpen,
  insignias: Award,
  informes: ChartColumn,
  cuentas: ShieldCheck,
  ajustes: Settings,
  familia: ContactRound,
  membresias: BriefcaseBusiness,
};
const needs: Partial<Record<Page, string>> = {
  alumnos: "students.list",
  cobros: "fees.getOutstanding",
  escanear: "attendance.scanStudentId",
  carne: "identification.getStudentCard",
  horario: "me.getSchedule",
  asistencia: "me.getAttendance",
  pagos: "billing.getStudentBalance",
  progreso: "me.getProgress",
  grupos: "groups.list",
  instructores: "instructors.list",
  turnos: "schedules.list",
  grados: "ranks.list",
  insignias: "milestones.list",
  informes: "reports.attendance",
  cuentas: "accounts.list",
  ajustes: "settings.get",
  familia: "contacts.list",
  membresias: "memberships.list",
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
    role: z.string().nullish(),
    twoFactorEnabled: z.boolean().optional(),
  }),
  session: z.object({ id: z.string() }),
});
type Session = z.infer<typeof sessionSchema>;
type AuthProps = ShellProps & { session: Session };
function currentRole(id: string) {
  const selected = sessionStorage.getItem("view:" + id);
  return selected && isRole(selected) ? selected : undefined;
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
  const [chosen, choose] = useState<Role | undefined>();
  const [menu, setMenu] = useState(false),
    [logoutError, setLogoutError] = useState(false);
  const canvas = useRef<HTMLDivElement>(null);
  const navigation = useRef(0);
  const [pendingTab, setPendingTab] = useState<Page>();
  function cancelNavigation() {
    navigation.current++;
    setPendingTab(undefined);
  }
  useEffect(() => {
    const cancel = () => cancelNavigation();
    window.addEventListener("popstate", cancel);
    return () => {
      navigation.current++;
      window.removeEventListener("popstate", cancel);
    };
  }, []);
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
  const allowed = access.data?.roles.filter(isRole) ?? [];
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
    enabled:
      (role === "student" || role === "guardian") && can("me.getStudents"),
  });
  const [now, setNow] = useState(() => props.initial?.now ?? Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);
  async function logout() {
    cancelNavigation();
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
  function switchRole(next: Role) {
    cancelNavigation();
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
    <Row key={r} title={roles[r]} onClick={() => switchRole(r)} />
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
  const family = role === "guardian" || role === "student";
  const school = context.data,
    fmt = formats(school, now);
  function available(p: Page) {
    if (
      p === "pagos" &&
      role === "student" &&
      !linked.data?.items.some((s) => s.self && s.adult)
    )
      return false;
    if (p === "insignias" && family) return can("milestones.listBadges");
    const op =
      p === "clases"
        ? role === "coach"
          ? "me.getClasses"
          : "classes.list"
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
  const page = legacyHome ? home : (props.search.page ?? home);
  const prepare = async (destination: Destination) => {
    if (!online || !role || !destination.page) return;
    const target = destination.page;
    const students = linked.data?.items.filter((s) =>
      role === "student" ? s.self : s.dependent,
    );
    const student =
      students?.find((s) => s.studentId === familyId) ?? students?.[0];
    const work: Promise<unknown>[] = [];
    if (target !== "mas") {
      const load = family
        ? modules.family
        : target === "alumnos" || target === "expediente"
          ? modules.students
          : target === "cobros"
            ? modules.billing
            : target === "exam"
              ? modules.exams
              : target === "clases" || target === "escanear"
                ? modules.classes
                : ["informes", "cuentas", "ajustes"].includes(target)
                  ? modules.management
                  : modules.academy;
      work.push(load());
      if (target === "alumnos" && wide)
        work.push(import("../../modules/student-table"));
      if (family && target === "pagos") work.push(modules.billing());
    }
    work.push(
      preparePage({
        cache: client,
        rpc,
        role,
        can,
        destination,
        today: fmt.today,
        student,
      }),
    );
    await Promise.allSettled(work);
  };
  const intent = (target: Page) =>
    target === page ? undefined : () => prepare({ page: target });
  const navigate = (destination: Destination) => {
    props.navigate(destination);
    canvas.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  };
  // Keep the current page mounted until the next tab has code and first-page data.
  // A later click, history change or account switch supersedes an earlier request.
  const openTab = async (target: Page) => {
    const ticket = ++navigation.current;
    if (target === page && !props.search.id && !props.search.day) {
      setPendingTab(undefined);
      canvas.current?.scrollTo(0, 0);
      window.scrollTo(0, 0);
      return;
    }
    setPendingTab(target);
    try {
      await prepare({ page: target });
    } finally {
      if (ticket === navigation.current) {
        setPendingTab(undefined);
        navigate({ page: target });
      }
    }
  };
  const go = (page: Page, id?: string, day?: string) => {
    if (!id && !day && (nav.includes(page) || more.includes(page)))
      return void openTab(page);
    cancelNavigation();
    if (
      page !== props.search.page ||
      id !== props.search.id ||
      day !== props.search.day
    )
      void prepare({ page, id, day });
    navigate({ page, id, day });
  };
  function screen() {
    if (
      page === "expediente" &&
      role === "admin" &&
      props.search.id &&
      can("students.getProfile")
    )
      return <Students />;
    if (!nav.includes(page) && !more.includes(page))
      return <Empty>Esta sección no está disponible en esta vista.</Empty>;
    if (page === "mas")
      return (
        <>
          <Heading title="Más" subtitle={roles[role!]} />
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
                  onClick={() => void openTab(p)}
                />
              );
            })}
          </div>
          {exit}
        </>
      );
    if (family) return <Family id={familyId} select={selectStudent} />;
    if (page === "alumnos") return <Students />;
    if (page === "cobros") return <Billing key={props.search.id} />;
    if (page === "exam") return <Exams />;

    if (["clases", "escanear"].includes(page)) return <Coach key={page} />;
    if (["informes", "cuentas", "ajustes"].includes(page))
      return <Management />;
    return <Academy key={page} />;
  }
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
      }}
    >
      <main className="workspace" key={role}>
        <header className="shell">
          {pendingTab && (
            <Delayed>
              <div
                role="status"
                aria-label={"Abriendo " + titles[pendingTab]}
                className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary motion-safe:animate-pulse"
              />
            </Delayed>
          )}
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
              <strong>
                {page === "hoy" || page === "escanear"
                  ? titles[page]
                  : roles[role]}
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
            <nav aria-label="Principal">
              {nav.map((p) => {
                const Icon = icons[p];
                return (
                  <Button
                    variant="plain"
                    key={p}
                    aria-current={
                      page === p ||
                      (p === "alumnos" && page === "expediente") ||
                      (p === "mas" && more.includes(page))
                        ? "page"
                        : undefined
                    }
                    onFocus={intent(p)}
                    onPointerEnter={intent(p)}
                    onTouchStart={intent(p)}
                    onClick={() => void openTab(p)}
                  >
                    <Icon size={23} />
                    {titles[p]}
                  </Button>
                );
              })}
            </nav>
            <Button
              variant="plain"
              className="profile"
              aria-haspopup="dialog"
              onClick={() => setMenu(true)}
            >
              <b className="sr-only">Mi cuenta</b>
              <Avatar profile name={user.name} /> <span>{user.name}</span>
              <ChevronDown size={16} />
            </Button>
          </div>
        </header>
        {!online && (
          <Alert variant="destructive" className="offline">
            Sin conexión. Vuelve a conectarte para guardar cambios.
          </Alert>
        )}
        <div ref={canvas} className="canvas">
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
          <Suspense fallback={null}>{screen()}</Suspense>
        </div>
        {menu && (
          <Modal title={user.name} close={() => setMenu(false)}>
            <p>
              {roles[role]} · {school.name}
            </p>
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
        )}
      </main>
    </ViewContext.Provider>
  );
}
