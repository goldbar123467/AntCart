#!/usr/bin/env bash
# Rebuilds kart models with Blender as a Python module. See scripts/works.py.
#   scripts/build-karts.sh razor parts      (or foundry, or several)
set -euo pipefail
cd "$(dirname "$0")/.."
py="${ANTCARTS_BPY_ENV:-$HOME/.cache/antcarts/bpy}/bin/python"
for which in "$@"; do
  out="$(mktemp -d)"
  if [ "$which" = foundry ]; then "$py" scripts/foundry.py -- "$out" --export | grep -iE "error|warn" || true
  else "$py" scripts/works.py -- "$which" "$out/$which.glb" | grep -vE "^[0-9:]+ \| INFO|^$" || true; fi
  [ -s "$out/$which.glb" ] || { echo "$which was not built"; exit 1; }
  npx gltf-transform meshopt "$out/$which.glb" "public/assets/karts/$which.glb" --level high
  rm -r "$out"
done
