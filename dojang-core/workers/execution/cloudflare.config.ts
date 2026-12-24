import { defineConfig, triggers, bindings } from "cf/config";
import { target } from "../../deployment.ts";
import { mailSettings } from "./mail-settings.ts";
export default defineConfig(() => {
  const { DB, queue, suffix, url, files, env } = target();
  const { from } = mailSettings(env, process.env);
  return {
    worker: {
      name: "jidokwan-dojang-execution" + suffix,
      entrypoint: "./index.ts",
      workersDev: false,
      compatibilityDate: "2026-10-01",
      compatibilityFlags: ["nodejs_compat"],
      triggers: [
        triggers.queue({
          name: queue,
          deadLetterQueue: "jidokwan-dojang-failed" + suffix,
          maxRetries: 5,
          maxBatchSize: 5,
        }),
      ],
      env: {
        DB,
        PRIVATE_FILES: files,
        EMAIL: bindings.sendEmail({ allowedSenderAddresses: [from] }),
        FROM: bindings.text(from),
        BETTER_AUTH_URL: bindings.text(url),
        INVITATION_SECRET: bindings.secret(),
      },
    },
  };
});
