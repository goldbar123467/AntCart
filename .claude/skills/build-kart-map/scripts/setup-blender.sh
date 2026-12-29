#!/usr/bin/env bash
# Installs Blender as a Python module, outside the repository. Once per machine.
#   .claude/skills/build-kart-map/scripts/setup-blender.sh
# Takes a few hundred MB. Set ANTCARTS_BPY_ENV to put it somewhere else.
set -euo pipefail
env="${ANTCARTS_BPY_ENV:-$HOME/.cache/antcarts/bpy}"
if [ ! -x "$env/bin/python" ]; then
  mkdir -p "$(dirname "$env")"
  # bpy only runs on the Python version it was built for: 5.3 wants 3.13.
  if command -v uv >/dev/null; then uv venv --python 3.13 "$env"
  else "$(command -v python3.13 || command -v python3)" -m venv "$env"; fi
fi
if ! "$env/bin/python" -c "import bpy" 2>/dev/null; then
  if command -v uv >/dev/null; then uv pip install --python "$env/bin/python" "bpy==5.3.1"
  else "$env/bin/python" -m pip install "bpy==5.3.1"; fi
fi
"$env/bin/python" -c "import bpy; print('Blender', bpy.app.version_string, 'ready in $env')"
