#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if command -v docker >/dev/null; then
  engine=docker
elif command -v podman >/dev/null; then
  engine=podman
else
  echo "Install Docker or Podman first." >&2
  exit 1
fi

# Parse the same local URL as the API without evaluating the .env as shell code.
config=$(node --env-file=.env --input-type=module <<'JS'
const url = new URL(process.env.DATABASE_URL);
const user=decodeURIComponent(url.username);
const password=decodeURIComponent(url.password);
const database=url.pathname.slice(1);
if (!["postgres:","postgresql:"].includes(url.protocol) ||
    !["localhost","127.0.0.1"].includes(url.hostname) ||
    ![database,user].every(value=>/^[a-zA-Z0-9_-]+$/.test(value)) ||
    !password || /[\r\n]/.test(password) || password==="password")
  throw new Error("Set a local PostgreSQL URL with a non-default password in .env");
console.log([database,user,url.port||5432,password].join("\n"));
JS
)
{
  read -r database
  read -r username
  read -r port
  IFS= read -r POSTGRES_PASSWORD
} <<< "$config"
export POSTGRES_PASSWORD
name="dojang-local-$database-$port"
if "$engine" container inspect "$name" >/dev/null 2>&1; then
  "$engine" start "$name"
else
  "$engine" run -d --name "$name" -e POSTGRES_PASSWORD \
    -e POSTGRES_USER="$username" -e POSTGRES_DB="$database" \
    -v "$name-data:/var/lib/postgresql/data" \
    -p "127.0.0.1:$port:5432" docker.io/library/postgres:17
fi
for _ in {1..30}; do
  if "$engine" exec "$name" pg_isready -h 127.0.0.1 -U "$username" -d "$database" >/dev/null; then
    exit 0
  fi
  sleep 1
done
echo "PostgreSQL did not become ready" >&2
exit 1
