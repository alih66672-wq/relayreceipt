#!/bin/sh
# Demonstrates the app using a private temporary copy; never changes your checkout.
set -eu
project=$(CDPATH='' cd "$(dirname "$0")" && pwd)
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT HUP INT TERM
cp "$project/example-search.js" "$temp/search.js"
cp "$project/example-notes.md" "$temp/notes.md"
node "$project/cli.mjs" capture --root "$temp" --brief "$project/example-brief.json" --out "$temp/handoff.json" -- search.js notes.md
printf '\n=== First handoff ===\n'
node "$project/cli.mjs" verify --root "$temp" --receipt "$temp/handoff.json"
printf '\n// Updated after handoff\n' >> "$temp/search.js"
printf '\n=== After a separate edit ===\n'
status=0
node "$project/cli.mjs" verify --root "$temp" --receipt "$temp/handoff.json" || status=$?
test "$status" = 2
printf '\nSuccess: the tool detected a stale handoff.\n'
