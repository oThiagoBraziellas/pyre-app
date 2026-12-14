#!/usr/bin/env bash
# Sobe um Postgres 17 descartável em Docker, roda os testes e remove o contêiner.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="pyre-test-pg-$$"
PORT="${PYRE_TEST_PG_PORT:-55432}"
PW="$(openssl rand -hex 16)"
DOCKER="docker"; docker info >/dev/null 2>&1 || DOCKER="sg docker -c docker"
cleanup() { $DOCKER rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT
$DOCKER run -d --rm --name "$NAME" -e POSTGRES_PASSWORD="$PW" -e POSTGRES_DB=pyre -p "127.0.0.1:$PORT:5432" postgres:17-alpine >/dev/null
for _ in $(seq 1 60); do
  $DOCKER exec "$NAME" pg_isready -U postgres -d pyre >/dev/null 2>&1 && break; sleep 1
done
sleep 1
export TEST_ADMIN_URL="postgres://postgres:$PW@127.0.0.1:$PORT/pyre"
export TEST_APP_PASSWORD="$(openssl rand -hex 16)"
export TEST_APP_URL="postgres://pyre_app:$TEST_APP_PASSWORD@127.0.0.1:$PORT/pyre"
npx vitest run "$@"
