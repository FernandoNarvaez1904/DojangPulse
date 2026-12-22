# Ji Do Kwan · Dojang Core

One TanStack Start application serves the Spanish portal and API from the same
origin. The Cloudflare Worker entry point in `src/worker.ts` delegates page
requests to TanStack Start, authentication to Better Auth and RPC calls to
oRPC. Drizzle uses the Worker's D1 binding. Each school needs its own deployment,
database and authentication secret.

## Build and test

Run from this directory using Node 22.19+ and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm format:check
pnpm test
```

Tests apply the SQL migrations to a disposable in-memory Miniflare D1 binding.
They do not need Cloudflare credentials, a database server or a .env file.
The build generates the route tree before type checking.

## Development and deployment

- Use `pnpm dev` for Vite development. Set BETTER_AUTH_SECRET in a private
  .dev.vars file using .dev.vars.example as a template. Vite uses simulated
  bindings in development. It does not automatically migrate them.
- The production configuration in cloudflare.config.ts points at
  app.jidokwantkd.com and the jidokwan-dojang D1 database. Replace the domain,
  binding and db:migrate target before installing a different school.
- Generate SQL with `pnpm db:generate`, review it and commit the SQL and Drizzle
  snapshots. Store additional triggers in custom migrations. The legacy/postgres
  directory is historical reference only.
- **pnpm db:migrate targets the remote database.** Review pending migrations and
  back up existing data before running it.
- Run `pnpm deploy` with Cloudflare CLI access to Domains and VV. The Worker
  requires BETTER_AUTH_SECRET as a Cloudflare secret. For a first deployment
  supply a securely generated secret via the CLI secrets-file option. Do not
  commit it or rotate it on routine deploys. CI checks builds and tests only.

## Access

The portal uses same-origin cookies. Registration grants no school access.
Verify the first administrator's identity and account ID independently before
running the following in the D1 console with the verified ID.

```sql
UPDATE "dojang-core_user" SET role = 'admin'
WHERE id = '<verified-user-id>' RETURNING id, role;
```

The staff role can read active groups. Admins can also create groups. A coach
record alone grants no account permissions. Creating a group writes its audit
event in the same D1 batch.

| Route | Purpose |
| --- | --- |
| GET /health | Worker liveness |
| GET /ready | D1 connectivity and groups schema |
| /auth/* | Better Auth sessions, email login and account administration |
| POST /rpc/health | Public oRPC health check |
| POST /rpc/groups/list | Staff and admin group list |
| POST /rpc/groups/create | Admin creation with `{"json":{"name":"Juniors"}}` |

## School records (migration 0002)

Every person receives a permanent registration.student_id such as JDK-7K3M9X2Q.
Join registration.person_id to persons.id. The numeric key stays internal.
The migration backfills existing people, including coaches. Archive people to
retain history. A duplicate ID fails the whole insert, so retry the insert
on a registration.student_id uniqueness error. IDs are public identifiers,
never authentication credentials.

Before migrating, check old prevRank and nextRank names against ranks.name.
Unmatched names abort the migration. Confirm legacy height (cm), weight (kg)
and timed requirements (assumed days) before interpreting existing values.
Finalized promotions are immutable. A pass updates currentRank atomically.
A weekly schedule uses ISO weekday 1–7, minutes after local midnight,
an IANA timezone and ISO dates. Individual class instances are separate.
Photo keys reference private storage. Keep medical and contact data private.

Use integer minor units for billing. Each membership specifies a currency.
Fees snapshot the amount for YYYY-MM and payments may be partial. Payments
are immutable. The database does not automatically issue invoices or run
charges. Trigger audit events use actor_id 'system' and omit sensitive values.
Application-level user attribution is currently available for group creation.
