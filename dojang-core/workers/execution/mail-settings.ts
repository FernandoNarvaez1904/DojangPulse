import { z } from "zod";

const mailbox = z.string().trim().toLowerCase().pipe(z.email());

export function mailSettings(
  env: "development" | "production",
  vars: NodeJS.ProcessEnv,
) {
  const from = mailbox.parse(
    vars.EMAIL_FROM?.trim() ||
      (env === "development"
        ? "portal@example.test"
        : "portal@notify.jidokwantkd.com"),
  );
  return { from };
}
