#!/usr/bin/env bash
set -euo pipefail

MYSQL_BASE="/tmp/salesdesk_crm_mysql"
MYSQL_DATA="$MYSQL_BASE/data"
MYSQL_RUN="$MYSQL_BASE/run"
MYSQL_SOCK="$MYSQL_RUN/mysqld.sock"
MYSQL_PID="$MYSQL_RUN/mysqld.pid"
MYSQL_LOG="$MYSQL_RUN/mysqld.log"
MYSQL_PORT="${DB_PORT:-3307}"

REDIS_DATA="/tmp/salesdesk_crm_redis"
REDIS_PORT="${REDIS_PORT:-6380}"
REDIS_BIN="/home/mehedi/Desktop/MediConnectBD/MediConnectBDbackend/.local/bin/redis-server"

mkdir -p "$MYSQL_RUN" "$REDIS_DATA"

start_mysql() {
  if mysqladmin --protocol=tcp -h 127.0.0.1 -P "$MYSQL_PORT" -u root ping >/dev/null 2>&1; then
    echo "MySQL 8.0 already running on 127.0.0.1:$MYSQL_PORT"
    return 0
  fi

  if [ ! -d "$MYSQL_DATA/mysql" ]; then
    echo "Initializing MySQL 8.0 InnoDB data directory at $MYSQL_DATA..."
    rm -rf "$MYSQL_DATA"
    /usr/sbin/mysqld --no-defaults \
      --initialize-insecure \
      --basedir=/usr \
      --datadir="$MYSQL_DATA" \
      --log-error="$MYSQL_LOG"
  fi

  echo "Starting MySQL 8.0 InnoDB server on 127.0.0.1:$MYSQL_PORT..."
  /usr/sbin/mysqld --no-defaults \
    --basedir=/usr \
    --datadir="$MYSQL_DATA" \
    --socket="$MYSQL_SOCK" \
    --pid-file="$MYSQL_PID" \
    --port="$MYSQL_PORT" \
    --bind-address=127.0.0.1 \
    --character-set-server=utf8mb4 \
    --collation-server=utf8mb4_unicode_ci \
    --default-time-zone=+00:00 \
    --innodb-buffer-pool-size=256M \
    --max-connections=150 \
    --log-error="$MYSQL_LOG" \
    --daemonize

  for i in {1..30}; do
    if mysqladmin --protocol=tcp -h 127.0.0.1 -P "$MYSQL_PORT" -u root ping >/dev/null 2>&1; then
      echo "MySQL 8.0 ready on 127.0.0.1:$MYSQL_PORT"
      return 0
    fi
    sleep 0.5
  done

  echo "MySQL failed to start. Check $MYSQL_LOG"
  cat "$MYSQL_LOG" || true
  exit 1
}

start_redis() {
  if [ -x "$REDIS_BIN" ]; then
    if ! ss -tln | grep -q ":$REDIS_PORT "; then
      echo "Starting Redis on 127.0.0.1:$REDIS_PORT..."
      "$REDIS_BIN" --bind 127.0.0.1 --port "$REDIS_PORT" --dir "$REDIS_DATA" --daemonize yes --appendonly yes
    else
      echo "Redis already running on 127.0.0.1:$REDIS_PORT"
    fi
  fi
}

case "${1:-start}" in
  start)
    start_mysql
    start_redis
    ;;
  stop)
    if mysqladmin --protocol=tcp -h 127.0.0.1 -P "$MYSQL_PORT" -u root ping >/dev/null 2>&1; then
      mysqladmin --protocol=tcp -h 127.0.0.1 -P "$MYSQL_PORT" -u root shutdown
    fi
    ;;
  *)
    echo "Usage: $0 {start|stop}"
    exit 1
    ;;
esac
