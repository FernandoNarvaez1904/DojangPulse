import { bindings, defineConfig } from "cf/config";
export default defineConfig(({ mode }) => ({
  worker: {
    name: "jidokwan-dojang",
    entrypoint: "./src/worker.ts",
    compatibilityDate: "2026-10-01",
    compatibilityFlags: ["nodejs_compat"],
    domains: ["app.jidokwantkd.com"],
    workersDev: false,
    env: {
      DB: bindings.d1({ id: "a5850bca-3e65-46ba-ad1b-088eb0c1ba90" }),
      BETTER_AUTH_URL: bindings.text(
        mode === "production"
          ? "https://app.jidokwantkd.com"
          : "http://localhost:3000",
      ),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}));
