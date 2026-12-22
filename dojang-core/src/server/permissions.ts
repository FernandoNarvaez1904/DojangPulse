import { os } from "@orpc/server";
export const procedure = os.$context<{ headers: Headers }>();
export const roles = [
  "admin",
  "staff",
  "coach",
  "student",
  "guardian",
  "user",
] as const;
export const grants = [
  "medical.read",
  "medical.update",
  "promotions.approve",
] as const;
