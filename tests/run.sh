#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node cli.mjs
node tests/check.mjs
node tests/oracle.mjs
node tests/bench.mjs >/dev/null
if [ "${BROWSER_TESTS:-0}" = 1 ]; then node tests/browser.cjs; fi
if [ -n "${READER_PYTHON:-}" ]; then
  temp=$(mktemp -d .reader.XXXXXXXX)
  trap 'rm -f "$temp"/*.wif "$temp"/*.json; rmdir "$temp"' EXIT
  for sample in 'harbor 3' 'eight 4' 'triangle 2' 'tide 5'; do
    set -- $sample
    node cli.mjs "$1" "$2" "$2" wif > "$temp/$1.wif"
    node cli.mjs "$1" "$2" "$2" json > "$temp/$1.json"
  done
  "$READER_PYTHON" tests/external.py "$temp"/*.wif
  if [ -n "${CAPTURE:-}" ] && [ "${BROWSER_TESTS:-0}" = 1 ]; then
    "$READER_PYTHON" tests/external.py "$CAPTURE/390.wif" "$CAPTURE/1280.wif"
  fi
fi
