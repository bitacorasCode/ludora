# PostgreSQL backup and restore

The operator owns retention, verifies that copies can be restored, and decides
when to switch the API to a recovered database. Keep production backups and
database credentials outside the repository.

For a production incident, check the database's **Recovery** page on Render.
If point-in-time recovery is available, it creates a separate instance that
you can validate before switching application connections. For a portable
logical backup, use **Recovery → Create export** when available, or use
`pg_dump` with the procedure below. To restore a Render export, extract the
archive and use the extracted directory in place of the dump file.
[Render Postgres recovery and backups](https://render.com/docs/postgresql-backups)

## Create, restore, and verify a logical backup

1. Create libpq services named `ludora-backup` for the source and
   `ludora-restore` for a **separate, empty database**. For a Render source,
   use the host, port, database name, and user from its external connection
   details with TLS. Keep connection settings and passwords in private
   [service](https://www.postgresql.org/docs/18/libpq-pgservice.html) and
   [password](https://www.postgresql.org/docs/18/libpq-pgpass.html) files outside
   the repository. Use PostgreSQL client tools and a restore target that match
   the source's major version.
   [Render connection details](https://render.com/docs/postgresql-creating-connecting)

2. Create the backup in a private directory. The archive contains application
   data, schema, and Prisma migration history. It includes the rate-limit table
   and its function while omitting the short-lived bucket rows.

   ```bash
   umask 077
   ludora_backup_dir="$HOME/ludora-backups"
   mkdir -p "$ludora_backup_dir"
   ludora_backup_file="$ludora_backup_dir/ludora-$(date -u +%Y%m%dT%H%M%SZ).dump"
   pg_dump --dbname='service=ludora-backup' --format=custom \
     --exclude-table-data='public.rate_limit_buckets' --file="$ludora_backup_file" &&
     pg_restore --list "$ludora_backup_file"
   ```

   For a one-time export, you can pass the source connection fields directly.
   Set `PGSSLMODE=require` for the Render connection. Replace
   `--dbname='service=ludora-backup'` with `--host`, `--port`, `--username`,
   and `--dbname` using the external connection details. Add `--password`
   for an interactive password prompt.

   Store the archive in encrypted, access-controlled storage. Record the backup
   time and the result so operators know which snapshot is available.
   [PostgreSQL pg_dump reference](https://www.postgresql.org/docs/18/app-pgdump.html)

3. Confirm the target identity and restore into the empty database. Restore in
   a single transaction so an error leaves the target empty.

   ```bash
   psql -X --dbname='service=ludora-restore' --command='\conninfo'
   pg_restore --dbname='service=ludora-restore' --no-owner --no-privileges \
     --single-transaction "$ludora_backup_file"
   ```

4. Verify the restored data and schema. Compare expected user and profile
   data, confirm the latest migration recorded in the snapshot, and check that
   the rate-limit table and function were restored. Keep the target disconnected
   from production and its mail workers during a rehearsal.

   ```sql
   SELECT count(*) AS users FROM public.users;
   SELECT count(*) AS profiles FROM public.user_profiles;
   SELECT migration_name FROM public._prisma_migrations
   WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
   ORDER BY finished_at DESC LIMIT 1;
   SELECT to_regclass('public.rate_limit_buckets') AS rate_limit_table,
          to_regprocedure('public.increment_rate_limit_bucket(text,integer,integer,integer)') AS rate_limit_function;
   ```

   For an actual cutover, review what changed after the snapshot and address
   restored sessions, password-reset links, and queued emails before pointing
   production at the recovered database.
   [PostgreSQL pg_restore reference](https://www.postgresql.org/docs/18/app-pgrestore.html)
