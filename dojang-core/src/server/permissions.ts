import { os } from "@orpc/server";
export const procedure = os.$context<{ headers: Headers }>();
export const roles = ["admin", "coach", "student", "guardian", "user"] as const;
export const grants = ["promotions.approve"] as const;
