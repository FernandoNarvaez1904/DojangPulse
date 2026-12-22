import { defineConfig, triggers, bindings } from "cf/config";
import { target } from "../../deployment.ts";
export default defineConfig(() => {
  const { DB, queue, suffix } = target();
  return {
    worker: {
      name: "jidokwan-dojang-scheduler" + suffix,
      entrypoint: "./index.ts",
      workersDev: false,
      compatibilityDate: "2026-10-01",
      compatibilityFlags: ["nodejs_compat"],
      triggers: [triggers.scheduled({ schedule: "* * * * *" })],
      env: { DB, JOBS: bindings.queue({ name: queue }) },
    },
  };
});
