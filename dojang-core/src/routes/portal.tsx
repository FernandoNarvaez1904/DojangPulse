import { ButtonLink } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { searchSchema } from "../lib/navigation";
import { PortalLoading } from "../components/ui/loading";
import { Application } from "../components/app-shell/application";
import "../styles/portal.css";
import "../styles/controls.css";
export const Route = createFileRoute("/portal")({
  loader: async () => {
    if (import.meta.env.SSR)
      return (await import("../server/portal.server")).loadPortal();
    return undefined;
  },
  headers: () => ({ "Cache-Control": "private, no-store", Vary: "Cookie" }),
  validateSearch: searchSchema,
  component: Workspace,
  pendingComponent: PortalLoading,
  errorComponent: () => (
    <main>
      <ButtonLink href="/">Volver al portal</ButtonLink>
    </main>
  ),
});
function Workspace() {
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  return (
    <Application
      initial={Route.useLoaderData()}
      search={search}
      navigate={(next) => void navigate({ search: next })}
    />
  );
}
