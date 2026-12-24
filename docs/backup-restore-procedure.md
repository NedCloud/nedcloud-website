# Backup, Restore & PostgreSQL Upgrade Runbook

> **TL;DR:** Backups are gzipped SQL dumps created with `pg_dump | gzip` (7-day retention). Restores use `gunzip -c ... | psql`.

---

## Back Up the Database (Docker)

```bash
docker exec nedcloud-db pg_dump -U nedcloud -d nedcloud | gzip > "nedcloud_$(date +%Y%m%d_%H%M%S).sql.gz"
```

**Verify the backup isn't corrupted:**
```bash
gzip -t nedcloud_*.sql.gz && echo "OK"
```

---

## Restore a Backup (Docker)

> **Stop & check:** Restoring overwrites data in the target database. Verify your dump file with `gzip -t` first.

1. **Start Postgres (if stopped):**
   ```bash
   docker compose --env-file .env.local up -d postgres
   ```
2. **Load the dump:**
   ```bash
   gunzip -c nedcloud_YYYYMMDD_HHMMSS.sql.gz | docker exec -i nedcloud-db psql -U nedcloud -d nedcloud
   ```
3. **Check tables exist:**
   ```bash
   docker exec nedcloud-db psql -U nedcloud -d nedcloud -c "\dt"
   ```

*(Alternatively, `scripts/backup.sh` automates `pg_dump`, `gzip`, `gzip -t`, `chmod 600`, and retention cleanup via `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, optional `BACKUP_DIR` [default `/backups`], and `RETENTION_DAYS` [default `7`]. `scripts/restore.sh` validates with `gzip -t`, recreates the DB, and restores with `gunzip -c ... | psql -v ON_ERROR_STOP=1`.)*

---

## Upgrading PostgreSQL 16 → 19 (Docker)

> **Important:** PostgreSQL 18+ images mount `/var/lib/postgresql` (versioned `PGDATA` at `/var/lib/postgresql/19/docker`) instead of `/var/lib/postgresql/data`. Booting `postgres:19-alpine` against an old PG 16 volume **silently starts an empty DB**.

Do these 4 steps in order:

1. **Dump from the running PG 16 container:**
   ```bash
   docker exec nedcloud-db pg_dump -U nedcloud -d nedcloud | gzip > nedcloud_pg16_backup.sql.gz
   gzip -t nedcloud_pg16_backup.sql.gz && echo "Backup OK"
   ```
2. **Stop the stack and remove the old volume** *(only after step 1 prints `Backup OK`)*:
   ```bash
   docker compose --env-file .env.local down -v
   ```
   *(Or check the exact volume name with `docker volume ls` and remove only `<project>_postgres_data` if you want to keep other volumes.)*
3. **Start PostgreSQL 19** (initializes fresh `/var/lib/postgresql/19/docker`):
   ```bash
   docker compose --env-file .env.local up -d postgres
   ```
4. **Restore, migrate, and re-seed credentials:**
   ```bash
   gunzip -c nedcloud_pg16_backup.sql.gz | docker exec -i nedcloud-db psql -U nedcloud -d nedcloud
   docker compose --env-file .env.local --profile migrate run --rm migrate
   docker compose --env-file .env.local --profile migrate run --rm migrate npx prisma db seed
   ```
   *(For other existing `ADMIN`/`EDITOR` accounts after the Better Auth migration — add `-e RESET_2FA=true` if they also lost their authenticator/backup codes:)*
   ```bash
   USER_EMAIL=user@example.com USER_PASSWORD='strong-password' \
     docker compose --env-file .env.local --profile migrate run --rm \
     -e USER_EMAIL -e USER_PASSWORD migrate npx tsx scripts/set-user-password.ts
   ```

---

## Expected Restore Time (RTO)

| Database size | Typical time |
| :--- | :--- |
| `< 1 GB` | 2–5 min |
| `1–5 GB` | 5–15 min |
| `> 5 GB` | 15–30 min |

---

## Quick Troubleshooting

| Problem | Fix |
| :--- | :--- |
| `gzip -t` fails | Don't restore — dump is incomplete/corrupted. Re-run `pg_dump` or use an older backup. |
| `role "nedcloud" does not exist` | Check `DB_USER` in `.env.local` matches the `-U` flag. |
| `password authentication failed` | Pass `--env-file .env.local` to `docker compose` so `DB_PASSWORD` isn't skipped. |
| App boots to empty tables after PG upgrade | Old PG 16 volume wasn't dumped/restored into `/var/lib/postgresql`. Follow the 4-step upgrade above. |

---

## Contact

Support: `support@nedcloudsolutions.nl`
