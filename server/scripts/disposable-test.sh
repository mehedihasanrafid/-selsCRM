#!/usr/bin/env bash
# Own a fresh socket-only MySQL 8 instance for each run. Run as an ordinary user.
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:-test}
case "$mode" in test|perf|preview|smoke) ;; *) exit 2 ;; esac
umask 077
fixture=$(mktemp -d /tmp/salesdesk-v2-test-XXXXXXXX)
export NODE_ENV=test DB_HOST=127.0.0.1 DB_USER=salesdesk_test DB_NAME=salesdesk_test_local
export SALESDESK_TEST_DB="$DB_NAME" DB_SOCKET="$fixture/mysql.sock" STORAGE_LOCAL_DIR="$fixture/uploads"
export REDIS_URL=redis://127.0.0.1:1/15 SMTP_HOST=127.0.0.1 SMTP_PORT=1
DB_PASSWORD=$(openssl rand -hex 24)
export DB_PASSWORD
mkdir "$STORAGE_LOCAL_DIR"
mysqld --no-defaults --initialize-insecure --datadir="$fixture/data" --log-error="$fixture/init.log"
mysqld --no-defaults --datadir="$fixture/data" --socket="$DB_SOCKET" --skip-networking --mysqlx=OFF --pid-file="$fixture/db.pid" --log-error="$fixture/mysql.log" --default-time-zone=+00:00 &
db_pid=$!
shutdown_fixture() {
  if [[ -n ${api_pid:-} ]]; then kill "$api_pid" 2>/dev/null || true; wait "$api_pid" || true; fi
  if [[ -n ${worker_pid:-} ]]; then kill "$worker_pid" 2>/dev/null || true; wait "$worker_pid" || true; fi
  kill "$db_pid" 2>/dev/null || true
  wait "$db_pid" || true
  echo "Stopped private fixture at $fixture"
}
trap shutdown_fixture EXIT
for attempt in {1..100}; do
  if mysqladmin --no-defaults --socket="$DB_SOCKET" -uroot ping >/dev/null 2>&1; then break; fi
  sleep 0.2
done
mysql --no-defaults --socket="$DB_SOCKET" -uroot <<SQL
CREATE DATABASE salesdesk_test_local;
CREATE USER 'salesdesk_test'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL ON salesdesk_test_local.* TO 'salesdesk_test'@'localhost';
SQL
case "$mode" in
  test) npm test ;;
  perf) npm run test:perf && cat "$STORAGE_LOCAL_DIR/benchmark.json" && echo ;;
  preview|smoke)
    export PORT=${PORT:-4001} BIND_HOST=127.0.0.1
    if [[ "$mode" == preview && -z ${SEED_DEMO_PASSWORD:-} ]]; then
      read -rs -p 'Choose disposable fixture password: ' SEED_DEMO_PASSWORD
      echo
      [[ ${#SEED_DEMO_PASSWORD} -ge 8 ]] || exit 2
      export SEED_DEMO_PASSWORD
    fi
    SEED_LEAD_COUNT=250 npm run db:seed
    node dist/server.js & api_pid=$!
    node dist/worker.js & worker_pid=$!
    for attempt in {1..50}; do
      if curl -fsS "http://127.0.0.1:$PORT/api/v1/health/ready" >/dev/null 2>&1; then break; fi
      sleep 0.2
    done
    kill -0 "$api_pid" "$worker_pid"
    curl -fsS "http://127.0.0.1:$PORT/api/v1/health/ready"
    if [[ "$mode" == preview ]]; then wait "$api_pid"; fi ;;
esac
