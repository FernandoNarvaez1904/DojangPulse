import { createORPCClient, ORPCError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";
import type { SchoolClient } from "../server/router";

export const rpc: SchoolClient = createORPCClient(
  new RPCLink({ url: () => new URL("/rpc/v1", location.origin) }),
);
export const api = createTanstackQueryUtils(rpc);
export function errorMessage(error: unknown) {
  if (error instanceof ORPCError) {
    const messages: Record<string, string> = {
      BAD_REQUEST: "Verifica los datos e inténtalo de nuevo.",
      UNAUTHORIZED: "La sesión ha vencido.",
      FORBIDDEN: "No tienes permiso para esta acción.",
      NOT_FOUND: "No se encontró el registro.",
      CONFLICT:
        "El registro cambió o ya existe. Revisa los datos antes de volver a intentar.",
      TOO_MANY_REQUESTS: "Espera unos segundos antes de continuar.",
      OVERPAYMENT: "El pago excede el saldo pendiente.",
      CLASS_CONFLICT: "Hay otra clase en ese horario.",
      LAST_ADMIN: "No se puede quitar el último administrador.",
    };
    const message =
      messages[error.data?.reason] ??
      messages[error.code] ??
      "No se pudo completar la operación.";
    return (
      message + (error.data?.requestId ? " Ref. " + error.data.requestId : "")
    );
  }
  return error instanceof UserError
    ? error.message
    : "No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.";
}
export class UserError extends Error {}
export function createCache() {
  function handle(error: unknown) {
    if (error instanceof ORPCError && error.status === 401)
      location.replace("/");
  }
  return new QueryClient({
    queryCache: new QueryCache({ onError: handle }),
    mutationCache: new MutationCache({ onError: handle }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) =>
          count < 1 && !(error instanceof ORPCError && error.status < 500),
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false, networkMode: "always" },
    },
  });
}
export type Item<
  F extends (...args: never[]) => Promise<{ items: unknown[] }>,
> = Awaited<ReturnType<F>>["items"][number];
export type Student = Item<typeof rpc.students.list>;
export type FamilyStudent = Item<typeof rpc.me.getStudents>;
export type Lesson = Item<typeof rpc.classes.list>;
export type Mark = Item<typeof rpc.attendance.getRoster>;
export type School = Awaited<ReturnType<typeof rpc.me.getPortalContext>>;

// A missing medical file is a valid empty state. Keep other failures actionable.
export async function medicalRecord(
  client: SchoolClient,
  input: { studentId: string },
) {
  try {
    return await client.medical.get(input);
  } catch (error) {
    if (error instanceof ORPCError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}
