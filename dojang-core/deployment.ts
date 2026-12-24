import { bindings } from "cf/config";

export function target() {
  const env = process.env.DOJANG_ENV ?? "development";
  if (env !== "development" && env !== "production")
    throw new Error("Invalid target");
  const prod = env === "production";
  const suffix = prod ? "" : "-development";
  return {
    env,
    suffix,
    url: prod ? "https://app.jidokwantkd.com" : "http://localhost:3000",
    DB: bindings.d1(
      prod
        ? { id: "a5850bca-3e65-46ba-ad1b-088eb0c1ba90" }
        : { name: "dojang-test" },
    ),
    files: bindings.r2({ name: "jidokwan-dojang-private" + suffix }),
    queue: "jidokwan-dojang-jobs" + suffix,
  } as const;
}
