#!/bin/bash
# Paint one picture: tools/art/make.sh <prompt> <out.png> [picture to attach ...]
# A place is place:<id>, and the same place at another time is again:<id>.
# Needs `codex` on the PATH and signed in. Prompts are the sections of prompts.md.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); name=$1; out=$(realpath -m "$2"); shift 2
part() { awk -v want="## $1" '/^## /{on=($0==want);next} on' "$here/prompts.md"; }
frame=; case $name in *:*) frame=${name%%:*}; name=${name#*:};; esac
[ -n "$(part "$name")" ] || { echo "No prompt called $name in prompts.md" >&2; exit 1; }
args=(); for picture in "$@"; do args+=(-i "$(realpath "$picture")"); done
room=$(mktemp -d); log="$room.log"
{ part start; [ -z "$frame" ] || part "$frame"; part "$name"; part style; } | codex exec --skip-git-repo-check --sandbox read-only -C "$room" "${args[@]}" - >"$log" 2>&1 || { tail -20 "$log" >&2; exit 1; }
session=$(grep -oiP 'session id: *\K[0-9a-f-]+' "$log" | head -1)
made=$(ls -t "${CODEX_HOME:-$HOME/.codex}/generated_images/$session"/*.png 2>/dev/null | head -1 || true)
[ -n "$made" ] || { echo "No picture came back:" >&2; tail -20 "$log" >&2; exit 1; }
cp "$made" "$out"; echo "$out"
