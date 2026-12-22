# Dojang Core

## Development

Use Node 22.19+ and pnpm 10.9.0. Run from this directory.

```sh
pnpm install --frozen-lockfile
pnpm verify
pnpm test:coverage
```

Verification checks formatting, service boundaries, ESLint, migration order,
the Worker build, TypeScript, serial integration tests, and the built Worker
in disposable Miniflare. Tests need no local database or cloud credentials.
The compiler is TypeScript 7. ESLint uses the TypeScript 6 parser API.

Use a private .dev.vars with BETTER_AUTH_SECRET, CLASS_QR_SECRET and a
localhost BETTER_AUTH_URL. Use independent high-entropy secrets of at least
32 characters. Development uses simulated bindings. Running pnpm dev does
not migrate a database. Tests are the reproducible in-memory setup.

## Architecture

The Worker exposes /auth, /rpc, /invite/accept, /files, /version, /health
and /ready. The remaining paths go to TanStack Start. The portal is login-only
apart from invitation, recovery, two-factor authentication and check-in links.
There is no public account creation or administrator dashboard.

[Operation inventory](../docs/api.md) and [engineering rules](../AGENTS.md).

Actions own their D1 batches. SQL identifiers marked with @ resolve to the
school table prefix. Bind every external value as a parameter. The single-row
audit context exists only inside a write batch. Trigger records inherit
the operation and actor. Guards fail a whole batch if a precondition fails.
Earlier migrations retain numeric internal relationships. Some administrative
API operations still accept numeric IDs. Student-facing operations use JDK IDs.

Use Drizzle for the base model and authentication tables. The operations
migration adds D1-specific SQL tables, columns, views and triggers outside
the Drizzle snapshot. Review any future table rebuild against those objects.
Run pnpm db:generate and review SQL. Never rewrite an applied migration.
Apply in filename order with the Cloudflare CLI. The SQL-only history guard
migration must precede 0003_operations on existing installations. The
Drizzle journal alone is insufficient. Legacy PostgreSQL files are archival.

## Installation and releases

See [operator runbook](../docs/release.md). Production uses the original
jidokwan-dojang D1 database. The staging binding rejects the production ID.
Deploy only via the gated workflow. Protect the staging domain with Access
before enabling traffic. Never copy production records into staging.
