#!/bin/sh
# The scripts live once in shared/scripts and are copied into every skill, so each skill works when installed alone.
cd "$(dirname "$0")/.." || exit 1
for d in skills/*/; do mkdir -p "$d/scripts" && cp shared/scripts/*.mjs "$d/scripts/"; done
echo "scripts copied into $(ls -d skills/*/ | wc -l | tr -d ' ') skills"
