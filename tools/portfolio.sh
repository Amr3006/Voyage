#!/usr/bin/env bash
# Run from the repository root. Each invocation owns a fresh cluster.
set -euo pipefail
unset VOYAGE_SYNTHETIC_GEMINI DATABASE_URL GEMINI_API_KEY STORAGE_HEALTH_URL PGDATABASE PGSERVICE PGUSER
export NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1 CI=1
export PORTFOLIO_FIXTURE=1 PGHOST=127.0.0.1 PGPORT=56414 API_BIND=127.0.0.1
work=$(mktemp -d /tmp/voyage-demo.XXXXXXXX)
work=$(cd "$work" && pwd -P)
trap 'if test -f "$work/db/postmaster.pid"; then pg_ctl -D "$work/db" -m fast stop; fi; rm -rf "$work"' EXIT
if pg_isready -q; then echo "Port already in use"; exit 1; fi
initdb -D "$work/db" -U voyage -A trust >/dev/null
export PGUSER=voyage
pg_ctl -D "$work/db" -l "$work/log" -o "-k $work -h $PGHOST -p $PGPORT" start
test "$(psql -XAt postgres -c 'show data_directory')" = "$(cd "$work/db" && pwd -P)"
for suite in "${@:-demo}"; do
 case "$suite" in api|gemini|demo|chromium|webkit|firefox) ;; *) exit 2;; esac
 groups=(default)
 case "$suite" in chromium|firefox|webkit) groups=(account other portfolio);; esac
 for group in "${groups[@]}"; do
   name="portfolio_${RANDOM}_$suite"
   createdb "$name"
   export TEST_DATABASE_URL="postgresql://voyage@$PGHOST:$PGPORT/$name"
   for file in apps/api/sql/[0-9][0-9][0-9]_*.sql; do
     if [[ $suite == api && $file == */013_* ]]; then
       psql -Xq -v ON_ERROR_STOP=1 "$name" -f tools/portfolio-upgrade.sql
     fi
     psql -Xq -v ON_ERROR_STOP=1 "$name" -f "$file"
   done
   if [[ $suite == gemini ]]; then
     echo "External Google processing of a fixed two-slot example only. Requires confirmed free tier and billing off."
     (cd apps/api && VOYAGE_SYNTHETIC_GEMINI=explicit-free-test node --test test/trips.test.cjs)
   elif [[ $suite == api ]]; then
     test "$(psql -XAt "$name" -c "SELECT source,status,home_currency,base_currency FROM ai_proposals,user_preferences,trips WHERE ai_enabled")" = "assistant|pending|KWD|JPY"
     (cd apps/api && npm run coverage)
   else
     browser=$suite
     echo "Browser $browser / $group"
     args=()
     case "$group" in
       account) args=(account.spec.cjs);;
       other) args=(assistant.spec.cjs reflow.spec.cjs security.spec.cjs);;
       portfolio) args=(portfolio.spec.cjs);;
     esac
     if [[ $suite == demo ]]; then browser=chromium; args=(portfolio.spec.cjs); fi
     var="${browser}_path"
     (cd apps/web && CHROMIUM_PATH="${!var:-}" node_modules/.bin/playwright test --browser="$browser" --workers=1 --timeout=90000 "${args[@]}")
   fi
   if [[ $suite == demo ]]; then
     before=$(psql -XAt -v ON_ERROR_STOP=1 "$name" -f tools/portfolio-check.sql)
     test -n "$before"
     pg_dump -Fc "$name" >"$work/check.dump"
     createdb "${name}_copy"
     pg_restore -e -d "${name}_copy" "$work/check.dump"
     test "$before" = "$(psql -XAt -v ON_ERROR_STOP=1 "${name}_copy" -f tools/portfolio-check.sql)"
     echo "Demo allocation, balance, version and cursor restored"
   fi
 done
done
