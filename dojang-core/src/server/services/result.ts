import { ORPCError } from "@orpc/server";
const rules = [
  [/overlap/i, "CLASS_CONFLICT", "The group already has a class at that time."],
  [
    /last admin/i,
    "LAST_ADMIN",
    "At least one administrator must remain active.",
  ],
  [
    /invalid promotion|final examination/i,
    "PROMOTION_CONFLICT",
    "The promotion cannot be applied.",
  ],
  [
    /immutable|permanent registration/i,
    "PROTECTED_RECORD",
    "This record is protected.",
  ],
  [/unique constraint/i, "DUPLICATE_RECORD", "The record already exists."],
  [
    /constraint failed|invalid unit/i,
    "STATE_CONFLICT",
    "Refresh the record and check its current state.",
  ],
] as const;
export type ServiceResponse<T> =
  | { success: true; data: T }
  | { success: false; code: string; message: string; reason: string };
export async function executeService<T>(
  run: () => Promise<T>,
): Promise<ServiceResponse<T>> {
  try {
    return { success: true, data: await run() };
  } catch (error) {
    if (error instanceof ORPCError)
      return {
        success: false,
        code: error.code,
        message: error.message,
        reason: error.code,
      };
    for (const [pattern, reason, message] of rules) {
      if (pattern.test(String(error)))
        return { success: false, code: "CONFLICT", reason, message };
    }
    throw error;
  }
}
