#!/bin/sh
# Runs every test and compares its output with tests/expected/<name>.txt.
#   tests/run.sh            check (exit 1 on any difference)
#   tests/run.sh --minified the same on the file a release carries, built with the lines in SECURITY.md
#   tests/run.sh --update   write the current output as the new expectation (review the diff before committing)
# Needs Node. jsdom is installed once into $TRC_DEPS (default ~/.cache/temp-range-card-tests).
set -eu
cd "$(dirname "$0")/.."
deps=${TRC_DEPS:-${XDG_CACHE_HOME:-$HOME/.cache}/temp-range-card-tests}
if [ ! -d "$deps/node_modules/jsdom" ]; then
  mkdir -p "$deps"
  (cd "$deps" && npm install --silent jsdom@24.1.3)
fi
node --check temp-range-card.js
mkdir -p tests/expected
results=$(mktemp -d)
trap 'rm -rf "$results"' EXIT
trap 'exit 1' HUP INT TERM
card=temp-range-card.js skip=
if [ "${1:-}" = --minified ]; then
  mkdir "$results/build"
  cp temp-range-card.js "$results/build/"
  sed -n '/^```sh$/,/^```$/p' SECURITY.md | grep -v -e '^```' -e '^cmp ' > "$results/build/build.sh"
  (cd "$results/build" && sh -eu build.sh)
  card=$results/build/rebuilt.js skip=promises # reads the source's text
  head -n 1 "$card" | grep -q '^/\* Temperature Range Card [0-9].* \*/$' && node --check "$card" || { echo "SECURITY.md does not build the file"; exit 1; }
fi
# side by side, as many at a time as there are cores; what they printed is compared below, in order
export NODE_PATH="$deps/node_modules" results card
printf '%s\n' tests/*.js | xargs -n 1 -P "$(getconf _NPROCESSORS_ONLN || echo 2)" sh -c '
  n=$(basename "$1" .js)
  node "$1" "$card" > "$results/$n" 2>&1 || touch "$results/$n.crashed"' sh
fail=0
for t in tests/*.js; do
  n=$(basename "$t" .js)
  [ "$n" != "$skip" ] || continue
  exp=tests/expected/$n.txt
  out=$(cat "$results/$n")
  if [ -e "$results/$n.crashed" ]; then
    echo "FAIL $n (crashed)"; printf '%s\n' "$out"; fail=1; continue
  fi
  out=$(printf '%s\n' "$out" | grep -vE '^ ?Temperature Range Card.*github\.com' || true)  # version banner changes every release
  if [ "${1:-}" = --update ]; then
    printf '%s\n' "$out" > "$exp"; echo "upd  $n"
  elif [ ! -f "$exp" ]; then
    echo "new  $n (no expectation yet, run with --update)"; fail=1
  elif printf '%s\n' "$out" | diff -u "$exp" - > /dev/null; then
    echo "ok   $n"
  else
    echo "FAIL $n"; printf '%s\n' "$out" | diff -u "$exp" - || true; fail=1
  fi
done
exit $fail
