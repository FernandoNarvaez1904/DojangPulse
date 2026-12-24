#!/usr/bin/env bash
set -euo pipefail
: "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}" "${GITHUB_SHA:?}"
test "${DOJANG_ENV:?}" = production
test "${GITHUB_REF:-}" = refs/heads/main
test "$CLOUDFLARE_ACCOUNT_ID" = "5e35bc173f144491322f1b581a218c5b"
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
pnpm build
for job in execution scheduler; do
  (cd workers/$job && ../../node_modules/.bin/vite build && ../../node_modules/.bin/cf deploy --prebuilt --dry-run)
done
pnpm exec cf deploy --prebuilt --dry-run
pnpm db:migrate:production
for job in execution scheduler; do
  (cd workers/$job && ../../node_modules/.bin/cf deploy --prebuilt)
done
pnpm exec cf deploy --prebuilt
for attempt in 1 2 3; do
  if pnpm test:smoke; then exit 0; fi
  sleep 10
done
exit 1
