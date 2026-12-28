import { os } from "@orpc/server";
export const procedure = os.$context<{ headers: Headers }>();
export const roles = ["admin", "student", "guardian", "user"] as const;
