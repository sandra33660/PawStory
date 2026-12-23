#!/usr/bin/env bash
set -euo pipefail
test "${API_URL:-}" = "http://127.0.0.1:54321" || test "${API_URL:-}" = "http://localhost:54321"
DB=supabase_db_pawstory-synthetic-ci
docker inspect "$DB" --format '{{.Name}}' | grep -Fx "/$DB"
DUMP="${RUNNER_TEMP:?}/synthetic-public-backup.sql"
# All data is exclusively synthetic. The file is not uploaded as an artifact.
docker exec "$DB" pg_dump -U postgres -d postgres --data-only \
 --table=public.animals --table=public.journal_entries --table=public.health_reminders \
 --table=public.health_events --table=public.weight_entries --table=public.health_documents --table=public.pet_places > "$DUMP"
test -s "$DUMP"
# Fail closed: the HTTP test has removed A and should leave just B.
docker exec "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DO \$\$ BEGIN IF (SELECT count(*) FROM public.animals) <> 1 THEN RAISE EXCEPTION 'Unexpected synthetic baseline'; END IF; END \$\$;"
docker exec "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "SELECT public.delete_pawstory_data((SELECT user_id FROM public.animals LIMIT 1));"
docker exec "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "ALTER TABLE public.animals DISABLE TRIGGER pawstory_weight_changed;"
trap 'docker exec "$DB" psql -U postgres -d postgres -c "ALTER TABLE public.animals ENABLE TRIGGER pawstory_weight_changed;" >/dev/null 2>&1 || true' EXIT
docker exec -i "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 < "$DUMP" >/dev/null
docker exec "$DB" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -c "ALTER TABLE public.animals ENABLE TRIGGER pawstory_weight_changed;"
trap - EXIT
node tests/staging/backup-verify.mjs
rm -f "$DUMP"
