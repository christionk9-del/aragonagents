#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export DATABASE_URL="file:../data/test.db"
export SESSION_SECRET="test-session-secret"
export PORT=3456
if command -v fuser >/dev/null 2>&1; then
  fuser -k 3456/tcp >/dev/null 2>&1 || true
fi
pkill -f "next start -p 3456" >/dev/null 2>&1 || true
sleep 0.5
rm -f data/test.db data/test.db-journal
npx prisma db push --skip-generate
npx tsx scripts/generate-samples.ts
npx next start -p 3456 >/tmp/aragon-test-server.log 2>&1 &
PID=$!
cleanup() { kill "$PID" >/dev/null 2>&1 || true; }
trap cleanup EXIT
for i in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:3456/" >/dev/null; then
    break
  fi
  sleep 0.5
done
TEST_BASE_URL="http://127.0.0.1:3456" npx vitest run tests/api-isolation.test.ts
# Restart the server and confirm the SQLite file still authenticates a user.
kill "$PID" >/dev/null 2>&1 || true
npx next start -p 3456 >/tmp/aragon-test-server.log 2>&1 &
PID=$!
for i in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:3456/" >/dev/null; then
    break
  fi
  sleep 0.5
done
TEST_BASE_URL="http://127.0.0.1:3456" npx vitest run tests/api-isolation.test.ts -t "persists"
TEST_BASE_URL="http://127.0.0.1:3456" npx playwright test
