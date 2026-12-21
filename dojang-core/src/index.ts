import { createApi } from "./api.js";
import { env } from "./env.js";
import { db, connection } from "./server/db/index.js";

const server = createApi(db);
server.listen(env.PORT, () =>
  console.log("Dojang Core listening on port", env.PORT),
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => void connection.end()));
}
