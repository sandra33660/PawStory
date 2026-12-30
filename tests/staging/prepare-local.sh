#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STAGE="${1:?pass a fresh throwaway directory}"
case "$STAGE" in "$ROOT"|"$ROOT/supabase"|/) echo 'Refuse non-isolated staging path' >&2; exit 1;; esac
test ! -e "$STAGE"
mkdir -p "$STAGE"
supabase init --workdir "$STAGE"
mkdir -p "$STAGE/supabase/migrations" "$STAGE/supabase/functions"
if [ "${STAGING_LEGACY_ONLY:-0}" = "1" ]; then
  cp "$ROOT/tests/staging/baseline-v1-observed.sql" "$STAGE/supabase/migrations/202612210000_synthetic_baseline.sql"
else
  cp "$ROOT/tests/staging/baseline-v1.sql" "$STAGE/supabase/migrations/202612210000_synthetic_baseline.sql"
  cp "$ROOT"/supabase/migrations/*.sql "$STAGE/supabase/migrations/"
fi
cp -R "$ROOT/supabase/functions/delete-account" "$STAGE/supabase/functions/"
python3 - "$STAGE/supabase/config.toml" <<'PY'
import re,sys,pathlib,os
p=pathlib.Path(sys.argv[1]);s=p.read_text()
s=re.sub(r'^project_id\s*=.*$', 'project_id = "pawstory-synthetic-ci"',s,flags=re.M)
s=re.sub(r'^enable_confirmations\s*=.*$', 'enable_confirmations = '+('true' if os.getenv('STAGING_CONFIRM_EMAIL')=='1' else 'false'),s,flags=re.M)
s=re.sub(r'^additional_redirect_urls\s*=.*$', 'additional_redirect_urls = ["pawstory://auth/confirm", "pawstory://auth/recovery"]',s,flags=re.M)
s=re.sub(r'^enable_signup\s*=.*$', 'enable_signup = true',s,flags=re.M)
s=re.sub(r'^double_confirm_changes\s*=.*$', 'double_confirm_changes = true',s,flags=re.M)
p.write_text(s)
PY
test ! -f "$STAGE/supabase/.temp/project-ref"
