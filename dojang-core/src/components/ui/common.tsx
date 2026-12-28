import { useEffect, useState, useRef, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RankTitle } from "./belt";
import {
  Inbox,
  type LucideIcon,
  X,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "./button";
import { Confirmation } from "./confirmation";
import {
  Dialog,
  DialogHeader,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "./dialog";
import { Avatar as AvatarRoot, AvatarImage, AvatarFallback } from "./avatar";
import { Badge } from "./badge";
import { Alert } from "./alert";
import { Loading, type Shape } from "./loading";
import { toast } from "sonner";
import { UserError, errorMessage } from "../../client/client";

import { initials, label } from "../../lib/format";
type Content = { children: ReactNode };
export type QueryState = {
  isPending: boolean;
  error: unknown;
  refetch: () => unknown;
};
type ModalProps = Content & {
  title: ReactNode;
  close: () => void;
  busy?: boolean;
  dirty?: boolean;
};
type RowProps = {
  title: ReactNode;
  detail?: ReactNode;
  end?: ReactNode;
  onClick?: (button: HTMLButtonElement) => void;
  avatar?: string;
  avatarImage?: string | null;
  onIntent?: () => void;
};
type HeadingProps = {
  title: string;
  back?: () => void;
  children?: ReactNode;
  subtitle?: ReactNode;
};
const avatarColors = [
  "bg-[#e7efff] text-[#244c9c]",
  "bg-[#e1f3ef] text-[#176556]",
  "bg-[#efebfc] text-[#614898]",
  "bg-[#fbecdf] text-[#88481e]",
];
export function Avatar(props: {
  name: string;
  image?: string | null;
  profile?: boolean;
}) {
  return (
    <AvatarRoot aria-hidden={!props.profile} className="size-9">
      {props.image &&
        /^\/files\/photo\/JDK-[0-9A-HJKMNP-TV-Z]{8}$/.test(props.image) && (
          <AvatarImage loading="lazy" alt="" src={props.image} />
        )}
      <AvatarFallback
        className={
          props.profile
            ? "bg-primary text-xs font-bold text-primary-foreground"
            : `text-xs font-bold ${avatarColors[Array.from(props.name).reduce((n, c) => n + c.charCodeAt(0), 0) % avatarColors.length]}`
        }
      >
        {initials(props.name)}
      </AvatarFallback>
    </AvatarRoot>
  );
}
export function Status({ value }: { value: string }) {
  const tone =
    value === "active" || value === "present"
      ? "success"
      : value === "absent" || value === "cancelled"
        ? "destructive"
        : value === "late" || value === "scheduled" || value === "excused"
          ? "secondary"
          : "muted";
  return <Badge variant={tone}>{label(value)}</Badge>;
}
export function Heading(props: HeadingProps) {
  return (
    <div className="heading">
      <div>
        {props.back && (
          <Button variant="link" onClick={props.back}>
            <ArrowLeft size={17} /> Volver
          </Button>
        )}
        <h1>{props.title}</h1>
        {props.subtitle && <p>{props.subtitle}</p>}
      </div>
      {props.children}
    </div>
  );
}
export function Row(props: RowProps) {
  const content = (
    <>
      {props.avatar && <Avatar name={props.avatar} image={props.avatarImage} />}
      <span className="flex-1 min-w-0">
        <strong>{props.title}</strong>
        {props.detail && <small>{props.detail}</small>}
      </span>
      {props.end}
      {props.onClick && <ChevronRight aria-hidden size={17} />}
    </>
  );
  return props.onClick ? (
    <Button
      variant="plain"
      className="line"
      onFocus={props.onIntent}
      onPointerEnter={props.onIntent}
      onTouchStart={props.onIntent}
      onClick={(event) => props.onClick?.(event.currentTarget)}
    >
      {content}
    </Button>
  ) : (
    <div className="line">{content}</div>
  );
}
export function Empty({
  children,
  icon: Icon = Inbox,
  hint,
  action,
}: Content & { icon?: LucideIcon; hint?: string; action?: ReactNode }) {
  return (
    <div className="empty" data-compact={!hint && !action}>
      <span className="empty-icon" aria-hidden>
        <Icon size={23} strokeWidth={1.7} />
      </span>
      <div role="status">
        <p>{children}</p>
        {hint && <small>{hint}</small>}
      </div>
      {action}
    </div>
  );
}
export function State(props: {
  query: QueryState;
  shape?: Shape;
  count?: number;
}) {
  const q = props.query;
  return q.error ? (
    <Alert variant="destructive" className="flex flex-wrap items-center gap-2">
      {errorMessage(q.error)}{" "}
      <Button variant="link" onClick={() => void q.refetch()}>
        Reintentar
      </Button>
    </Alert>
  ) : q.isPending ? (
    <Loading shape={props.shape} count={props.count} />
  ) : null;
}
export function Modal(props: ModalProps) {
  useEffect(() => {
    if (!props.dirty) return;
    const protect = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [props.dirty]);
  const [discard, setDiscard] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(open, details) => {
        if (open) return;
        if (props.busy || props.dirty) details.cancel();
        if (props.busy) return;
        if (props.dirty) setDiscard(true);
        else props.close();
      }}
    >
      <DialogContent className="workspace" showCloseButton={false}>
        <DialogHeader className="flex-row items-center justify-between gap-3">
          <DialogTitle className="text-xl font-extrabold">
            {typeof props.title === "string" ? (
              <RankTitle title={props.title} />
            ) : (
              props.title
            )}
          </DialogTitle>
          <DialogClose
            render={<Button variant="ghost" size="icon" />}
            aria-label="Cerrar"
            disabled={props.busy}
          >
            <X />
          </DialogClose>
        </DialogHeader>
        {props.children}
        {discard && (
          <Confirmation
            title="¿Descartar los cambios sin guardar?"
            destructive
            action="Descartar"
            onCancel={() => setDiscard(false)}
            onConfirm={props.close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
export function useAction() {
  const client = useQueryClient(),
    locked = useRef(false);
  const action = useMutation({
    mutationFn: async (job: () => Promise<void>) => {
      if (!navigator.onLine)
        throw new UserError("Se necesita conexión a internet.");
      await job();
    },
    onSuccess: () => {
      void client.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== "session",
      });
    },
  });
  async function run(
    job: () => Promise<void>,
    message: string | (() => string) = "Cambios guardados",
  ) {
    if (locked.current) return false;
    locked.current = true;
    try {
      await action.mutateAsync(job);
      if (message)
        toast.success(typeof message === "function" ? message() : message);
      return true;
    } catch (e) {
      if (e instanceof Error && "status" in e && e.status === 409)
        void client.invalidateQueries();
      toast.error(errorMessage(e));
      return false;
    } finally {
      locked.current = false;
    }
  }
  return {
    run,
    busy: action.isPending,
    error: action.error ? errorMessage(action.error) : null,
  };
}
export function More(props: {
  next?: string | null;
  onClick: () => void;
  busy: boolean;
  blocked: boolean;
  failed: boolean;
  atEnd?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { next, onClick, blocked, failed, atEnd } = props;
  useEffect(() => {
    const node = ref.current;
    if (!node || !next || blocked || failed) return;
    if (atEnd !== undefined) {
      if (atEnd) onClick();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          onClick();
        }
      },
      {
        rootMargin: "200px",
        scrollMargin: "200px",
      } as IntersectionObserverInit,
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [next, onClick, blocked, failed, atEnd]);
  if (!next) return null;
  return (
    <div
      ref={ref}
      className="min-h-px text-center text-sm text-muted-foreground"
      role="status"
    >
      {failed ? (
        <Button variant="link" disabled={blocked} onClick={onClick}>
          Reintentar carga
        </Button>
      ) : props.busy ? (
        <span className="block p-3">Cargando…</span>
      ) : null}
    </div>
  );
}
