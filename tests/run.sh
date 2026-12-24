#!/bin/sh
# Runs independent test sections at the same time, then adds up the hand counts.
cd "$(dirname "$0")/.." || exit 1
if command -v node >/dev/null 2>&1; then engine="node -"; else engine="osascript -l JavaScript -"; fi
parts="rules hands0 hands1 hands2 hands3 games0 games1 games2 games3"
tmp=$(mktemp -d) || exit 1
for part in $parts; do
  { echo "var PART = '$part';"; cat js/engine.js js/strategy.js tests/tests.js; } | $engine > "$tmp/$part" 2>&1 &
done
wait
status=0
for part in $parts; do
  echo "== $part"; cat "$tmp/$part"
  grep -q "ALL PASSED" "$tmp/$part" || status=1
done
want="1302540 1098240 123552 54912 10200 5108 3744 624 40"
got=$(cat "$tmp"/hands* | awk '/^COUNTS/ { for (i = 2; i <= 10; i++) n[i] += $i } END { for (i = 2; i <= 10; i++) printf "%s%d", (i > 2 ? " " : ""), n[i] }')
if [ "$got" = "$want" ]; then echo "ok   all 2,598,960 five-card hands classified"; else echo "FAIL hand counts: $got"; status=1; fi
for part in $parts; do rm -f "$tmp/$part"; done
rmdir "$tmp"
[ $status = 0 ] && echo "EVERYTHING PASSED"
exit $status
