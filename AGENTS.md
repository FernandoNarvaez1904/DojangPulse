# Dojang Core
Run pnpm in dojang-core. Keep the single-school TanStack Start Worker, oRPC, Better Auth and D1 architecture. Use strict TypeScript and Zod. Keep server code out of browser imports.
Each operation goes in services/<domain>/{actions,queries}/<operation>/<operation>.ts.
Export its input schema. Actions mutate, queries read. Neither calls another operation. Share logic through utilities. Inject the database. Check both permissions and relationships. Never trust actor IDs supplied by clients.
Use D1 batches with database guards for concurrent writes. Preserve immutable school IDs, posted money and examinations. Audit changes without sensitive values.
Run pnpm verify. Test with disposable Miniflare D1, serially. Seed queries and check action effects directly with SQL. Do not mock Drizzle.
Use additive migrations. Never rewrite applied migrations. Keep secrets out of source. Production is the only deployed environment. Release from main after successful checks.
