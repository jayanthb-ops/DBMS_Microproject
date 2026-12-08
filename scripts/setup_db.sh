#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR/.."
ENV_FILE="$ROOT_DIR/backend/.env"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-bank_user}"
DB_PASSWORD="${DB_PASSWORD:-bank_pass123}"

echo "Loading schema into MySQL ($DB_USER@$DB_HOST:$DB_PORT)..."
MYSQL_PWD="$DB_PASSWORD" mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" < "$ROOT_DIR/sql/01_schema.sql"
echo "Loading seed data..."
MYSQL_PWD="$DB_PASSWORD" mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" < "$ROOT_DIR/sql/02_seed_data.sql"
echo "Done! Database banking_analytics initialized successfully."
