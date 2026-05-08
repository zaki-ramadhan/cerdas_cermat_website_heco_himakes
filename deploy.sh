#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="${PROJECT_DIR:-/var/www/html/cerdas_cermat_website_heco_himakes}"
BACKEND_DIR="${BACKEND_DIR:-$PROJECT_DIR/backend}"
FRONTEND_DIR="${FRONTEND_DIR:-$PROJECT_DIR/frontend}"
BRANCH="${BRANCH:-master}"

RUN_MIGRATIONS="${RUN_MIGRATIONS:-1}"
SYNC_FRONTEND_TO_PUBLIC="${SYNC_FRONTEND_TO_PUBLIC:-1}"
FIX_PERMISSIONS="${FIX_PERMISSIONS:-1}"

WEB_USER="${WEB_USER:-apache}"
WEB_GROUP="${WEB_GROUP:-apache}"

HTTPD_SERVICE="${HTTPD_SERVICE:-httpd}"
QUEUE_SERVICE="${QUEUE_SERVICE:-heco-queue}"
REVERB_SERVICE="${REVERB_SERVICE:-heco-reverb}"
SCHEDULER_SERVICE="${SCHEDULER_SERVICE:-}"

log() {
    printf '\n==> %s\n' "$1"
}

require_cmd() {
    command -v "$1" >/dev/null 2>&1 || {
        echo "Command not found: $1" >&2
        exit 1
    }
}

restart_service_if_set() {
    local service_name="$1"
    if [[ -n "$service_name" ]]; then
        log "Restart service: $service_name"
        systemctl restart "$service_name"
    fi
}

require_cmd git
require_cmd php
require_cmd composer
require_cmd npm

log "Masuk project"
cd "$PROJECT_DIR"

if [[ -n "$(git status --porcelain)" ]]; then
    echo "Working tree tidak bersih. Commit/stash perubahan local server dulu sebelum deploy." >&2
    exit 1
fi

log "Pull latest code"
git pull --ff-only origin "$BRANCH"

log "Backend: composer install"
cd "$BACKEND_DIR"
export COMPOSER_ALLOW_SUPERUSER=1
composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader

log "Backend: clear cache"
php artisan optimize:clear

if [[ "$RUN_MIGRATIONS" == "1" ]]; then
    log "Backend: migrate database"
    php artisan migrate --force
fi

log "Backend: cache config/views"
php artisan config:cache
php artisan view:cache

log "Backend: queue restart signal"
php artisan queue:restart || true

log "Frontend: install dependencies"
cd "$FRONTEND_DIR"
if [[ -f package-lock.json ]]; then
    npm ci
else
    npm install
fi

log "Frontend: build"
npm run build

if [[ "$SYNC_FRONTEND_TO_PUBLIC" == "1" ]]; then
    log "Sync frontend build ke Laravel public"
    mkdir -p "$BACKEND_DIR/public/assets"
    cp -a "$FRONTEND_DIR/dist/assets/." "$BACKEND_DIR/public/assets/"
    cp -f "$FRONTEND_DIR/dist/index.html" "$BACKEND_DIR/public/index.html"
fi

if [[ "$FIX_PERMISSIONS" == "1" ]]; then
    log "Fix writable permissions"
    chown -R "$WEB_USER:$WEB_GROUP" "$BACKEND_DIR/storage" "$BACKEND_DIR/bootstrap/cache" "$BACKEND_DIR/public"
    chmod -R 775 "$BACKEND_DIR/storage" "$BACKEND_DIR/bootstrap/cache"
    chmod -R 755 "$BACKEND_DIR/public"
fi

restart_service_if_set "$HTTPD_SERVICE"
restart_service_if_set "$QUEUE_SERVICE"
restart_service_if_set "$REVERB_SERVICE"
restart_service_if_set "$SCHEDULER_SERVICE"

log "Deployment selesai"
