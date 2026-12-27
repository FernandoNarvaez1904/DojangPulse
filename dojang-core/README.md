# Dojang Core

## Development

Use Node 22.19+ and pnpm 10.9.0. Run from this directory.

```sh
pnpm install --frozen-lockfile
pnpm verify
pnpm test:coverage
pnpm benchmark
```

Verification checks formatting, service boundaries, ESLint, migration order,
the Worker build, TypeScript, serial integration tests, and the built Worker
in disposable Miniflare. Tests need no local database or cloud credentials.
The benchmark runs during verification and separately with `pnpm benchmark`.
It reports median and p95 router latency for two student queries and a
50-person roster using 1,000 seeded students. The 500 ms p95 check catches
large regressions on shared runners. It excludes network latency and real
authentication.
The compiler is TypeScript 7. ESLint uses the TypeScript 6 parser API.

To check authenticator setup in mobile WebKit and desktop Chromium, run
`pnpm exec playwright-core install chromium webkit` once, then `pnpm build`
and `pnpm test:authenticator`. The check uses disposable D1 accounts and
decodes the QR shown in the browser to verify the sign-in flow.

Use a private .dev.vars with BETTER_AUTH_SECRET, INVITATION_SECRET,
CLASS_QR_SECRET and a
localhost BETTER_AUTH_URL. Use independent high-entropy secrets of at least
32 characters. Development uses simulated bindings. Running pnpm dev does
not migrate a database. Tests are the reproducible in-memory setup.

## Architecture

The Worker exposes /auth, /rpc/v1, /invite/accept, /files, /version, /health
and /ready. The remaining paths go to TanStack Start. The portal is login-only
apart from invitations, recovery, two-factor authentication and sign-out.
Student search, printable IDs, student QR and barcode generation, and
student self-check-in are available through the API only.
There is no public account creation or administrator dashboard.

[Operation inventory](../docs/api.md) and [engineering rules](../AGENTS.md).

Actions own their D1 batches. SQL identifiers marked with @ resolve to the
school table prefix. Bind every external value as a parameter. The single-row
audit context exists only inside a write batch. Trigger records inherit
the operation and actor. Guards fail a whole batch if a precondition fails.
D1 uses numeric relationships internally. The public contract uses opaque
string IDs and permanent JDK codes. Read the [v1 migration guide](../docs/api.md)
before connecting a client.

Drizzle tracks the D1 tables and declares the SQL-managed balance view.
Disposable D1 tests compare table names, column names and types, and the
balance view columns after migration. SQL owns triggers and view definitions.
Review table rebuilds against these objects and existing constraints.
Migration 0006 records the existing operations schema in the Drizzle snapshot
and adds the attendance feed and its triggers. Migration 0007 adds revision counters for concurrent edits. Apply both before the v1 Worker.
Migrations 0008 through 0011 add [examinations, cycle credit and milestones](../docs/examinations.md). Apply them before updating the execution, scheduler and application Workers together. The fee uniqueness index now includes the billing source. Older Workers using the original two-column conflict target cannot generate monthly fees after migration 0009.
Run pnpm db:generate and review SQL. Never rewrite an applied migration.
Apply in filename order with the Cloudflare CLI. The SQL-only history guard
migration must precede 0003_operations on existing installations. The
Drizzle journal alone is insufficient. Legacy PostgreSQL files are archival.

## Installation and releases

See [operator runbook](../docs/release.md). Production uses the original
jidokwan-dojang D1 database.
Release from main after verification. Use disposable Miniflare D1 for tests.
