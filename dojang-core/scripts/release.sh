#!/usr/bin/env bash
set -euo pipefail
: "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}" "${EMAIL_FROM:?}" "${GITHUB_SHA:?}"
case "${DOJANG_ENV:?}" in
  staging) : "${STAGING_DB_ID:?}" "${ACCESS_ID:?}" "${ACCESS_SECRET:?}" ;;
  production) test "${GITHUB_REF:-}" = refs/heads/main ;;
  *) exit 1 ;;
esac
test "$CLOUDFLARE_ACCOUNT_ID" = "5e35bc173f144491322f1b581a218c5b"
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
pnpm build
for job in execution scheduler; do
  (cd workers/$job && ../../node_modules/.bin/vite build && ../../node_modules/.bin/cf deploy --prebuilt --dry-run)
done
pnpm exec cf deploy --prebuilt --dry-run
pnpm "db:migrate:$DOJANG_ENV"
for job in execution scheduler; do
  (cd workers/$job && ../../node_modules/.bin/cf deploy --prebuilt)
done
pnpm exec cf deploy --prebuilt
for attempt in 1 2 3; do
  if pnpm test:smoke; then exit 0; fi
  sleep 10
done
exit 1
