# Dojang Core

One installation serves one school from one dedicated PostgreSQL database.
Use a separate installation, database and auth secret for each additional
school. The server expects same-origin browser requests.

## Setup

Run from this directory with Node.js 22.13+ and pnpm 10.

1. Run `pnpm install --frozen-lockfile`.
2. If you have no local configuration, copy `.env.example` to `.env`. Set
   DATABASE_URL to the school's PostgreSQL database, replace the example
   password and set BETTER_AUTH_SECRET to the output of `openssl rand -hex 32`.
   Set BETTER_AUTH_URL to the public origin of the server.
3. Start PostgreSQL. For a new local Docker or Podman database, use
   `./start-database.sh` with a local URL. For an existing native PostgreSQL
   installation, use its own startup command. Use a direct connection for migrations.
4. Run `pnpm db:migrate` and then `pnpm dev`. For a compiled build, run
   `pnpm build && pnpm start`.

## Access and endpoints

- `GET /health` checks the process. `GET /ready` verifies database access and the groups schema.
- `/auth/*` provides Better Auth email registration, login, sessions and admin operations.
- New accounts have no access to school data. The local `staff` role can
  list groups. The `admin` role can also create groups and manage accounts.
  Being a coach in the roster grants no account permissions.
- To bootstrap the first administrator, register normally, verify the user ID
  with the operator and run the following against the school database with
  the verified ID substituted. An existing organization role does not grant
  installation-wide administrator access.

```sql
UPDATE "dojang-core_user" SET role = 'admin'
WHERE id = '<verified-user-id>' RETURNING id, role;
```

Use an authenticated session cookie and POST JSON to oRPC endpoints.

| Endpoint | Body | Access |
| --- | --- | --- |
| /rpc/health | `{}` | Public |
| /rpc/groups/list | `{}` | Staff and admins |
| /rpc/groups/create | `{"json":{"name":"Juniors"}}` | Admins |

Group creation writes an audit event within the same transaction.
Archive groups with archived_at to exclude them from the list.

## Upgrading a pre-migration database

Stop the old API, back up the database and test on a copy. Never merge
schools. The migration stops when multiple organizations are present.
For tables still prefixed with `tkd-core_`, export DATABASE_URL and run
`psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f scripts/rename-tables.sql`
first. Skip that script for fresh or already renamed databases.

Run `pnpm db:migrate`. If old class timestamps represent local wall time,
supply the original zone, e.g. `LEGACY_TIMEZONE=America/Managua pnpm db:migrate`.
The default is UTC. Birth dates become calendar dates. For historical
attendance and evaluation rows, recorded_at reflects migration time.
Resolve invalid instructors, duplicate attendance, invalid measurements
or other constraint violations on the source data before retrying.

Populated organization, invitation, membership and example post tables are
preserved as independent `legacy_dojang_*` snapshots outside the application
schema. Restrict access to those snapshots and review them before removal.
The session's obsolete active organization field is removed. Verify account
roles separately before reopening access.

## Development

Use `pnpm db:generate` after schema edits, review the SQL and commit the
migration and snapshots together. `pnpm db:push` is a compatibility alias for
`pnpm db:migrate` so custom instructor checks and migration history are preserved.

Run `pnpm format:check`, `pnpm typecheck` and `pnpm build`.
Run `pnpm test` after installing dependencies. Each test gets a fresh
in-memory PGlite database and runs the checked-in SQL migrations through
Drizzle. The HTTP test uses an ephemeral loopback port. Local and CI runs
require no .env file, database service, Docker or database credentials.
The production API continues to use PostgreSQL through postgres.js.
