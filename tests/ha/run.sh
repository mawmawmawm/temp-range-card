#!/bin/sh
# Starts an empty Home Assistant (compose.yaml), checks the card in a real browser (check.js) and throws it away again.
#   tests/ha/run.sh [dir with node_modules/playwright]     HA=stable|beta|dev|2026.10.4, OUT=dir for the picture, TRC_CHROME=browser
# Exit 1: the card failed. Exit 2: Home Assistant or the demo data did not come up, which says nothing about the card.
set -u
deps=$(cd "${1:-.}" && pwd)
cd "$(dirname "$0")"
export PORT="${PORT:-8124}"
docker compose up -d --quiet-pull || exit 2
node check.js "http://localhost:$PORT" "$deps"
code=$?
[ $code -eq 0 ] || docker compose logs --no-color | grep -v ' INFO ' | tail -60
docker compose down -v -t 0 >/dev/null 2>&1 # at once: nothing of it is kept
exit $code
