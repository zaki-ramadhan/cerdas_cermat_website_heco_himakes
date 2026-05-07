#!/usr/bin/env bash
set -Eeuo pipefail

BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SYSTEMD_DIR="$BASE_DIR/systemd"
CRON_FILE="$BASE_DIR/cron/heco-scheduler.cron"

install -m 644 "$SYSTEMD_DIR/heco-queue.service" /etc/systemd/system/heco-queue.service
install -m 644 "$SYSTEMD_DIR/heco-reverb.service" /etc/systemd/system/heco-reverb.service

systemctl daemon-reload
systemctl enable --now heco-queue
systemctl enable --now heco-reverb

TEMP_CRON="$(mktemp)"
trap 'rm -f "$TEMP_CRON"' EXIT

crontab -l 2>/dev/null | grep -Fv "artisan schedule:run" > "$TEMP_CRON" || true
cat "$CRON_FILE" >> "$TEMP_CRON"
crontab "$TEMP_CRON"

echo "Setup selesai."
echo "Cek status queue   : systemctl status heco-queue"
echo "Cek status reverb  : systemctl status heco-reverb"
echo "Cek cron scheduler : crontab -l"
