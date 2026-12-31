#!/bin/bash
# Puts all that round.mjs needs into `pack`, so the Mac mini builds and installs nothing. For .github/workflows/daily-round.yml.
set -euo pipefail
places="pl/warsaw fr/paris gb/london" # PLACES in round.mjs, and a test compares them
if [ -n "${GITHUB_ACTIONS:-}" ]; then
  read -r -a list <<< "$places"
  node site/scripts/lean.mjs these "${list[@]}"
  npm ci
fi
PREPARE_ONLY="$places" node site/scripts/prepare.mjs
rm -rf pack
mkdir -p pack/site/public pack/site/scripts
for part in opencities.js viewer drive places; do cp -r "site/public/$part" pack/site/public/; done
cp site/scripts/{round,speed,frame*,new-shaders}.mjs pack/site/scripts/
echo "{\"commit\":\"$(git rev-parse HEAD)\"}" > pack/plan.json
du -sh pack
