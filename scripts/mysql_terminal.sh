#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../backend/.env"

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
DB_NAME="${DB_NAME:-banking_analytics}"

CMD="MYSQL_PWD='$DB_PASSWORD' mysql -h '$DB_HOST' -P '$DB_PORT' -u '$DB_USER' '$DB_NAME' --prompt='mysql [banking_analytics]> '"

if [[ "${1:-}" == "--new-window" ]]; then
  for term in ghostty alacritty kitty foot gnome-terminal xfce4-terminal xterm; do
    if command -v "$term" >/dev/null 2>&1; then
      case "$term" in
        ghostty|alacritty|kitty|foot)
          exec "$term" -e bash -lc "$CMD"
          ;;
        gnome-terminal)
          exec "$term" -- bash -lc "$CMD"
          ;;
        *)
          exec "$term" -e "bash -lc \"$CMD\""
          ;;
      esac
    fi
  done
  echo "No GUI terminal emulator found; starting MySQL CLI in current terminal."
fi

echo "Connecting to MySQL ($DB_USER@$DB_HOST:$DB_PORT/$DB_NAME)..."
eval "$CMD"
