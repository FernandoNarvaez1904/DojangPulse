import { bindings, defineConfig } from "cf/config";
import { target } from "./deployment.ts";
export default defineConfig(() => {
  const { env, url, DB, files, suffix } = target();
  return {
    worker: {
      name: "jidokwan-dojang" + suffix,
      entrypoint: "./src/worker.ts",
      compatibilityDate: "2026-10-01",
      compatibilityFlags: ["nodejs_compat"],
      domains: env === "development" ? [] : [new URL(url).hostname],
      workersDev: false,
      env: {
        DB,
        PRIVATE_FILES: files,
        BETTER_AUTH_URL: bindings.text(url),
        BETTER_AUTH_SECRET: bindings.secret(),
        INVITATION_SECRET: bindings.secret(),
        CLASS_QR_SECRET: bindings.secret(),
        BUILD_SHA: bindings.text(process.env.GITHUB_SHA ?? "development"),
      },
    },
  };
});
