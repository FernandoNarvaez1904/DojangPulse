import { ButtonLink } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { searchSchema } from "../lib/navigation";
import { Application } from "../components/app-shell/application";
import "../styles/portal.css";
export const Route = createFileRoute("/portal")({
  ssr: false,
  validateSearch: searchSchema,
  component: Workspace,
  pendingComponent: () => <main role="status">Abriendo el portal…</main>,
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
      search={search}
      navigate={(next) => void navigate({ search: next })}
    />
  );
}
