#!/usr/bin/env sh
set -eu
umask 077

BACKUP_DIR=${BACKUP_DIR:-/backups}
DB_HOST=${DB_HOST:-postgres}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-nedcloud}
DB_USER=${DB_USER:-nedcloud}
DB_PASSWORD=${DB_PASSWORD:-}
RETENTION_DAYS=${RETENTION_DAYS:-7}

log_info() {
  printf '[INFO] %s - %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"
}

log_error() {
  printf '[ERROR] %s - %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >&2
}

if [ -z "$DB_NAME" ] || [ -z "$DB_USER" ] || [ -z "$DB_PASSWORD" ]; then
  log_error "Missing required env vars: DB_NAME, DB_USER, DB_PASSWORD"
  exit 1
fi

timestamp=$(date '+%Y%m%d_%H%M%S')
backup_name="${DB_NAME}_${timestamp}.sql"
tmp_sql="${BACKUP_DIR}/${backup_name}.tmp"
final_gz="${BACKUP_DIR}/${backup_name}.gz"

cleanup() {
  rm -f "$tmp_sql" "${tmp_sql}.gz"
}
trap cleanup INT TERM EXIT

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

log_info "Waiting for PostgreSQL at ${DB_HOST}:${DB_PORT}..."
attempt=1
while [ "$attempt" -le 30 ]; do
  if pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -q; then
    break
  fi
  if [ "$attempt" -eq 30 ]; then
    log_error "PostgreSQL did not become ready in time."
    exit 1
  fi
  sleep 2
  attempt=$((attempt + 1))
done

export PGPASSWORD="$DB_PASSWORD"

log_info "Dumping database '${DB_NAME}'..."
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$tmp_sql"
gzip -f "$tmp_sql"
mv "${tmp_sql}.gz" "$final_gz"
chmod 600 "$final_gz"

log_info "Verifying backup integrity..."
if ! gzip -t "$final_gz"; then
  log_error "Backup integrity check failed."
  rm -f "$final_gz"
  exit 1
fi

file_size=$(du -h "$final_gz" | cut -f1)
log_info "Backup completed: ${final_gz} (${file_size})"

log_info "Removing backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -name "${DB_NAME}_*.sql.gz" -type f -mtime +"$RETENTION_DAYS" -delete

log_info "Done."
