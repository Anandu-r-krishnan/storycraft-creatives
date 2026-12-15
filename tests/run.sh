#!/bin/bash
# Runs every test in tests/cases against src, in WebKit. Uses made-up data only.   ./tests/run.sh [name]
set -uo pipefail
cd "$(dirname "$0")/.."
W=$(mktemp -d); trap 'kill $SRV 2>/dev/null; wait $SRV 2>/dev/null; rm -rf "$W"' EXIT
mkdir -p dist/.tools
[ dist/.tools/runner -nt tests/runner.swift ] || swiftc -O tests/runner.swift -o dist/.tools/runner || exit 1
/usr/bin/python3 tests/page.py "$W" || exit 1
PORT=$(/usr/bin/python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])')
/usr/bin/python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$W" >/dev/null 2>&1 & SRV=$!
sleep 1; BAD=0; N=0
FILES=(tests/cases/${1:-*}.js); case "${1:-}" in look|speed) FILES=("tests/$1.js"); SHOW=1 ;; esac
for f in "${FILES[@]}"; do
  { cat tests/helpers.js; echo "try{"; sed "s/__LOOK__/${LOOK:-dash}/" "$f"; echo "}catch(e){out.push('FAIL stopped: '+e.message)}"; cat tests/footer.js; } > "$W/case.js"
  OUT=$(dist/.tools/runner "http://127.0.0.1:$PORT/index.html" "$W/case.js" ${SHOT:+"$SHOT"} 2>/dev/null); RC=$?
  [ -n "${SHOW:-}" ] && grep "^ok " <<<"$OUT" | cut -c4-
  K=$(grep -c '^ok ' <<<"$OUT"); N=$((N+K))
  if [ $RC -ne 0 ]; then BAD=1; echo "FAILED $(basename "$f")"; grep -v '^ok ' <<<"$OUT"; else echo "passed $(basename "$f") ($K checks)"; fi
done
[ $BAD = 0 ] && echo "All $N checks passed" || { echo "TESTS FAILED"; exit 1; }
