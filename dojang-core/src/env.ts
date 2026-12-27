import { z } from "zod";
export const runtimeConfig = z.object({
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  INVITATION_SECRET: z.string().min(32),
});
export type RuntimeConfig = z.infer<typeof runtimeConfig>;
