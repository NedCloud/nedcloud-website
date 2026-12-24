#!/usr/bin/env sh
set -eu

DB_HOST=${DB_HOST:-postgres}
DB_PORT=${DB_PORT:-5432}
DB_USER=${DB_USER:-nedcloud}
DB_PASSWORD=${DB_PASSWORD:-}
TARGET_DB=${DB_NAME:-}

log_info() {
  printf '[INFO] %s - %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"
}

log_error() {
  printf '[ERROR] %s - %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >&2
  exit 1
}

if [ $# -ne 1 ]; then
  log_error "Usage: restore.sh <backup_file.sql.gz>"
fi

BACKUP_FILE="$1"
if [ ! -f "$BACKUP_FILE" ]; then
  log_error "Backup file not found: ${BACKUP_FILE}"
fi

if [ -z "$DB_USER" ] || [ -z "$DB_PASSWORD" ]; then
  log_error "Missing required env vars: DB_USER, DB_PASSWORD"
fi

if [ -z "$TARGET_DB" ]; then
  base_name=$(basename "$BACKUP_FILE")
  TARGET_DB=${base_name%%_*}
fi

if [ -z "$TARGET_DB" ]; then
  log_error "Could not determine target DB name. Set DB_NAME explicitly."
fi

log_info "Validating backup integrity..."
if ! gzip -t "$BACKUP_FILE" >/dev/null 2>&1; then
  log_error "Backup integrity check failed (gzip -t)."
fi
log_info "Backup integrity verified."

export PGPASSWORD="$DB_PASSWORD"

log_info "Recreating database '${TARGET_DB}' on ${DB_HOST}:${DB_PORT}..."
dropdb --if-exists -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$TARGET_DB"
createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$TARGET_DB"

log_info "Restoring '${BACKUP_FILE}' into '${TARGET_DB}'..."
gunzip -c "$BACKUP_FILE" | psql -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TARGET_DB"

log_info "Database '${TARGET_DB}' restored successfully from ${BACKUP_FILE}."
