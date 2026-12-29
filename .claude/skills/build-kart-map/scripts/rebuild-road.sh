#!/usr/bin/env bash
# Rebuilds road meshes from the layouts: export, Blender, compression, sizes.
# Run it after any change to src/render/courses/<id>.ts or scripts/road.py.
#   .claude/skills/build-kart-map/scripts/rebuild-road.sh tokyo [roof ...]
# Writes public/assets/maps/<id>.json, <id>/track_data.json and <id>.glb. The
# .blend files, for looking only, land in test-results/roads/.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../.."
[ $# -gt 0 ] || { echo "Name at least one map, for example: $0 tokyo"; exit 1; }
python="${ANTCARTS_BPY_ENV:-$HOME/.cache/antcarts/bpy}/bin/python"
[ -x "$python" ] || { echo "Blender is missing. Run $here/setup-blender.sh first."; exit 1; }
out=test-results/roads
mkdir -p "$out"
for map in "$@"; do node scripts/map-export.mjs "$map"; done
"$python" scripts/road.py -- "$out" "$@" >"$out/log.txt" 2>&1 || { tail -20 "$out/log.txt"; exit 1; }
grep triangles "$out/log.txt"
for map in "$@"; do
  npx gltf-transform meshopt "$out/$map.glb" "public/assets/maps/$map.glb" --level high >/dev/null
  node "$here/glb-size.mjs" "public/assets/maps/$map.glb"
done
