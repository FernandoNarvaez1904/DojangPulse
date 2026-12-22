import { ORPCError } from "@orpc/server";
export type ServiceResponse<T> =
  | { success: true; data: T }
  | { success: false; code: string; message: string };
export async function executeService<T>(
  run: () => Promise<T>,
): Promise<ServiceResponse<T>> {
  try {
    return { success: true, data: await run() };
  } catch (error) {
    if (error instanceof ORPCError)
      return { success: false, code: error.code, message: error.message };
    if (
      /constraint failed|Overpayment|Invalid promotion|Active instructor|Immutable|Final examination/i.test(
        String(error),
      )
    )
      return { success: false, code: "CONFLICT", message: "Data conflict" };
    throw error;
  }
}
