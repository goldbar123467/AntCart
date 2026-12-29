#!/usr/bin/env bash
# Rebuilds kart models with Blender as a Python module. See scripts/works.py.
#   scripts/build-karts.sh razor parts      (or foundry, wings, or several)
# A cel shader shows every rounded normal as a wobble in the edge of the light.
# scripts/pack-kart.mjs keeps the bits that show and drops everything nobody reads.
set -euo pipefail
cd "$(dirname "$0")/.."
py="${ANTCARTS_BPY_ENV:-$HOME/.cache/antcarts/bpy}/bin/python"
for which in "$@"; do
  out="$(mktemp -d)"
  if [ "$which" = foundry ]; then "$py" scripts/foundry.py -- "$out" --export | grep -iE "error|warn" || true
  elif [ "$which" = wings ]; then "$py" scripts/wings.py -- "$out" --export | grep -iE "error|warn" || true
  else "$py" scripts/works.py -- "$which" "$out/$which.glb" | grep -vE "^[0-9:]+ \| INFO|^$" || true; fi
  [ -s "$out/$which.glb" ] || { echo "$which was not built"; exit 1; }
  node scripts/pack-kart.mjs "$out/$which.glb" "$out/packed.glb" | grep -v "^prune"
  mv "$out/packed.glb" "public/assets/karts/$which.glb"
  rm -r "$out"
done
