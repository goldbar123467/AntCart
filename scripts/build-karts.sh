#!/usr/bin/env bash
# Rebuilds kart models with Blender as a Python module. See scripts/works.py.
#   scripts/build-karts.sh razor parts      (or foundry, or several)
# A cel shader shows every rounded normal as a wobble in the edge of the light, so
# normals keep 16 bits all the way to the GPU.
set -euo pipefail
cd "$(dirname "$0")/.."
py="${ANTCARTS_BPY_ENV:-$HOME/.cache/antcarts/bpy}/bin/python"
for which in "$@"; do
  out="$(mktemp -d)"
  if [ "$which" = foundry ]; then "$py" scripts/foundry.py -- "$out" --export | grep -iE "error|warn" || true
  else "$py" scripts/works.py -- "$which" "$out/$which.glb" | grep -vE "^[0-9:]+ \| INFO|^$" || true; fi
  [ -s "$out/$which.glb" ] || { echo "$which was not built"; exit 1; }
  npx gltf-transform meshopt "$out/$which.glb" "public/assets/karts/$which.glb" --level high \
    --quantize-position 16 --quantize-normal 16 --quantize-texcoord 14
  rm -r "$out"
done
