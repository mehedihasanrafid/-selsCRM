#!/usr/bin/env bash
# Own a fresh socket-only MySQL 8 instance for each run. Run as an ordinary user.
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:-test}
case "$mode" in test|perf|preview|smoke|restore) ;; *) exit 2 ;; esac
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
  # AppArmor can block signals to mysqld, so ask MySQL to stop over its private socket.
  # Retry briefly in case the server is still starting; never wait on one that did not stop.
  for attempt in {1..50}; do
    if ! jobs -pr | grep -qx "$db_pid"; then break; fi
    if mysqladmin --no-defaults --socket="$DB_SOCKET" --connect-timeout=2 -uroot shutdown >/dev/null 2>&1 \
      || kill "$db_pid" 2>/dev/null; then
      wait "$db_pid" || true
      break
    fi
    sleep 0.2
  done
  if jobs -pr | grep -qx "$db_pid"; then
    echo "Could not stop private MySQL (pid $db_pid) at $fixture" >&2
  else
    echo "Stopped private fixture at $fixture"
  fi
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
  restore)
    SEED_LEAD_COUNT=250 npm run db:seed
    mysql_cmd=(mysql --no-defaults --socket="$DB_SOCKET" -uroot --batch --skip-column-names)
    mysqldump --no-defaults --socket="$DB_SOCKET" -uroot --single-transaction --no-tablespaces "$DB_NAME" > "$fixture/backup.sql"
    "${mysql_cmd[@]}" -e 'CREATE DATABASE salesdesk_test_restore'
    "${mysql_cmd[@]}" salesdesk_test_restore < "$fixture/backup.sql"
    for table in leads user_sessions attachments identity_registry _schema_migrations; do
      original=$("${mysql_cmd[@]}" "$DB_NAME" -e "CHECKSUM TABLE $table" | cut -f2)
      restored=$("${mysql_cmd[@]}" salesdesk_test_restore -e "CHECKSUM TABLE $table" | cut -f2)
      [[ "$original" != NULL && "$original" == "$restored" ]]
    done
    tar -C "$fixture" -cf "$fixture/uploads.tar" uploads
    mkdir "$fixture/restored"
    tar -C "$fixture/restored" -xf "$fixture/uploads.tar"
    diff -qr "$STORAGE_LOCAL_DIR" "$fixture/restored/uploads"
    echo 'PASS restored database checksums and attachment directory comparison' ;;
  preview|smoke)
    export PORT=${PORT:-4001} BIND_HOST=127.0.0.1
    if [[ "$mode" == preview && -z ${SEED_DEMO_PASSWORD:-} ]]; then
      read -rs -p 'Choose disposable fixture password: ' SEED_DEMO_PASSWORD
      echo
      [[ ${#SEED_DEMO_PASSWORD} -ge 8 ]] || exit 2
      export SEED_DEMO_PASSWORD
    fi
    SEED_LEAD_COUNT=250 npm run db:seed
    if [[ "$mode" == smoke ]]; then export NODE_ENV=production APP_ORIGIN=https://review.invalid MAIL_CAPTURE_ONLY=true; fi
    node dist/server.js & api_pid=$!
    node dist/worker.js & worker_pid=$!
    for attempt in {1..50}; do
      if curl -fsS "http://127.0.0.1:$PORT/api/v1/health/ready" >/dev/null 2>&1; then break; fi
      sleep 0.2
    done
    kill -0 "$api_pid" "$worker_pid"
    curl -fsS "http://127.0.0.1:$PORT/api/v1/health/ready"
    curl -fsS "http://127.0.0.1:$PORT/api/v1/openapi.yaml" > /dev/null
    if [[ "$mode" == preview ]]; then wait "$api_pid"; fi ;;
esac
