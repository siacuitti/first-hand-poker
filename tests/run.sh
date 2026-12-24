#!/bin/sh
# Runs the four independent test sections at the same time.
cd "$(dirname "$0")/.." || exit 1
if command -v node >/dev/null 2>&1; then engine="node -"; else engine="osascript -l JavaScript -"; fi
tmp=$(mktemp -d) || exit 1
for part in hands rules games1 games2; do
  { echo "var PART = '$part';"; cat js/engine.js js/strategy.js tests/tests.js; } | $engine > "$tmp/$part" 2>&1 &
done
wait
status=0
for part in hands rules games1 games2; do
  echo "== $part"; cat "$tmp/$part"
  grep -q "ALL PASSED" "$tmp/$part" || status=1
  rm -f "$tmp/$part"
done
rmdir "$tmp"
exit $status
