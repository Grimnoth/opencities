#!/bin/bash
# Prepares the places in PLACES in the checkouts `a` and `b`, at the same time, with the scripts in `tool`. For .github/workflows/frames.yml.
read -r -a places <<< "$PLACES"
make() {
  cd "$1"
  node ../tool/site/scripts/lean.mjs these "${places[@]}"
  npm ci
  node ../tool/site/scripts/frames-bundle.mjs scope
  PREPARE_ONLY="$PLACES" node site/scripts/prepare.mjs
}
(set -e; make a) > a.log 2>&1 & one=$!
(set -e; make b) > b.log 2>&1 & two=$!
ok=0; wait $one || ok=1; wait $two || ok=1
tail -n 40 a.log b.log
exit $ok
