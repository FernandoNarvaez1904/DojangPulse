import { bindings } from "cf/config";
export function target() {
  const env = process.env.DOJANG_ENV ?? "development";
  if (!["development", "staging", "production"].includes(env))
    throw new Error("Invalid target");
  const prod = env === "production";
  const suffix = prod ? "" : "-" + env;
  const prodId = "a5850bca-3e65-46ba-ad1b-088eb0c1ba90";
  const id = prod
    ? prodId
    : env === "staging"
      ? process.env.STAGING_DB_ID
      : undefined;
  if (!prod && id === prodId) throw new Error("Refusing production D1");
  if (env === "staging" && id !== "68680efd-1e30-4287-9dea-fa8ed3f33745")
    throw new Error("Unexpected STAGING_DB_ID");
  const url = prod
    ? "https://app.jidokwantkd.com"
    : env === "staging"
      ? "https://staging-app.jidokwantkd.com"
      : "http://localhost:3000";
  return {
    env,
    suffix,
    url,
    DB: bindings.d1(id ? { id } : { name: "dojang-test" }),
    files: bindings.r2({ name: "jidokwan-dojang-private" + suffix }),
    queue: "jidokwan-dojang-jobs" + suffix,
  };
}
