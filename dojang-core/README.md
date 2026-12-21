# Dojang Core

Run commands from this directory with Node.js 22.13+ and pnpm 10.

## Local setup

1. Run `pnpm install --frozen-lockfile`.
2. Copy `.env.example` to `.env`. Set DATABASE_URL to a dedicated local PostgreSQL database and set BETTER_AUTH_SECRET to the output of `openssl rand -hex 32`. Keep BETTER_AUTH_URL aligned with the server origin and PORT.
3. Run `pnpm db:push` to apply the schema to the development database.
4. Run `pnpm dev` for watch mode or `pnpm build && pnpm start` for compiled JavaScript.

## Routes

- `GET /health` checks the server process only.
- `POST /rpc/health` accepts JSON `{}` and checks the oRPC handler.
- `/auth/*` serves Better Auth with email/password, organizations, admin and OpenAPI plugins. Use `/auth/sign-up/email`, `/auth/sign-in/email` and `/auth/get-session` for session authentication.

Run `pnpm typecheck` to check TypeScript without writing build output.

Existing tables use the `tkd-core_` prefix. Keep that prefix in the Drizzle schema and table filter when connecting to an existing database.
