import { defineConfig, triggers, bindings } from "cf/config";
import { target } from "../../deployment.ts";
export default defineConfig(() => {
  const { DB, queue, suffix, url, files } = target();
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
        EMAIL: bindings.sendEmail(),
        FROM: bindings.text(process.env.EMAIL_FROM ?? ""),
        BETTER_AUTH_URL: bindings.text(url),
        BETTER_AUTH_SECRET: bindings.secret(),
      },
    },
  };
});
