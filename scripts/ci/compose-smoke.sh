#!/usr/bin/env bash
set -euo pipefail

export POSTGRES_PASSWORD=comelect-compose-ci-fixture
export PAYLOAD_SECRET="$(openssl rand -hex 32)"
export APP_URL=http://127.0.0.1:3318
export HOST_PORT=3318
export STORAGE_DRIVER=local PAYMENT_PROVIDER=none SMTP_URL='' MAIL_FROM=''
export COMMERCE_WEBHOOK_URL='' COMMERCE_WEBHOOK_SECRET=''
export BOOTSTRAP_CODE='' BOOTSTRAP_EXPIRES_AT=''

project="comelect-f3-smoke-${GITHUB_RUN_ID:-$$}"
failed_project="${project}-failed"
override="$(mktemp)"
compose() { docker compose -p "$project" "$@"; }
failed_compose() { docker compose -p "$failed_project" -f compose.yaml -f "$override" "$@"; }
cleanup() {
  failed_compose down --volumes --remove-orphans >/dev/null 2>&1 || :
  compose down --volumes --remove-orphans >/dev/null 2>&1 || :
  rm -f "$override"
}
trap cleanup EXIT

cat >"$override" <<'EOF'
services:
  migrate:
    environment:
      DATABASE_URI: postgres://comelect:comelect-compose-ci-fixture@db:5432/missing
EOF

compose config --quiet
if [[ ${COMELECT_COMPOSE_USE_EXISTING:-0} == 1 ]]; then
  compose up --no-build -d --wait --wait-timeout 180 app
else
  compose up --build -d --wait --wait-timeout 180 app
fi
test "$(compose exec -T app id -u)" != 0
compose exec -T -e COMELECT_DEMO_SEED=1 app npm run seed:demo
compose exec -T app node -e "require('node:fs').writeFileSync('/app/data/media/compose-fixture','retained')"
compose up --no-build --no-deps --force-recreate -d --wait --wait-timeout 90 app
compose exec -T app node -e "require('node:assert/strict').equal(require('node:fs').readFileSync('/app/data/media/compose-fixture','utf8'),'retained')"
curl --fail --silent --show-error "${APP_URL}/api/v1/commerce/health/live"
curl --fail --silent --show-error "${APP_URL}/api/v1/commerce/health/ready"
curl --fail --silent --show-error "${APP_URL}/api/v1/commerce/products/demo-cuaderno-marea" | grep -Fq '"Cuaderno Marea"'

compose stop db
test "$(curl --silent --show-error --output /dev/null --write-out '%{http_code}' "${APP_URL}/api/v1/commerce/health/ready")" = 503
curl --fail --silent --show-error "${APP_URL}/api/v1/commerce/health/live"
compose stop app

failed_compose up -d --no-build --wait --wait-timeout 90 db
if failed_compose up -d --no-build app; then
  echo "The app started even though the migration failed." >&2
  exit 1
fi
test -z "$(failed_compose ps --status running --quiet app)"
