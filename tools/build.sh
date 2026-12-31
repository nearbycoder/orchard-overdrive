#!/usr/bin/env bash
# From any working directory with Blood 0.0.28 and Python 3.10+ on PATH.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/simulation"
export BLOOD_DB="${BLOOD_DB:-${XDG_CACHE_HOME:-$HOME/.cache}/orchard-overdrive/blood}"
blood --version | grep -F "blood 0.0.28 " || { echo "Orchard Overdrive needs Blood 0.0.28" >&2; exit 1; }
blood check
blood test
blood lint
BLOOD_CPU=-mno-simd128 blood build orchard --emit cdylib --target wasm32-unknown-unknown --release -o ../docs/play/game.wasm
chmod 644 ../docs/play/game.wasm
python3 "$root/tools/layout.py"
