import { createServer } from "node:http";
import { os } from "@orpc/server";
import { RPCHandler } from "@orpc/server/node";
import { toNodeHandler } from "better-auth/node";
import { env } from "./env.js";
import { connection } from "./server/db/index.js";
import { auth } from "./server/lib/auth.js";

const handleAuth = toNodeHandler(auth);
const health = () => ({ status: "ok" });
const rpc = new RPCHandler({ health: os.handler(health) });

const server = createServer(async (req, res) => {
  try {
    const path = req.url?.split("?")[0];
    if (path === "/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(health()));
      return;
    }
    if (path?.startsWith("/auth/")) {
      await handleAuth(req, res);
      return;
    }
    if (path?.startsWith("/rpc/")) {
      const { matched } = await rpc.handle(req, res, { prefix: "/rpc" });
      if (matched) return;
    }
    res.writeHead(404).end();
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

server.listen(env.PORT, () =>
  console.log("Dojang Core listening on port", env.PORT),
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => void connection.end()));
}
