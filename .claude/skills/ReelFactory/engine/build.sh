#!/usr/bin/env bash
# build.sh <slug> check   -> voice + stills for review
# build.sh <slug>         -> voice + finished MP4
set -euo pipefail
cd "$(dirname "$0")/.."
[ -s .cache/fonts/accent.woff2 ] && [ -x .cache/venv/bin/python ] || bash engine/setup.sh
.cache/venv/bin/python engine/voice.py "$1" 2>/dev/null || .cache/venv/bin/python engine/voice.py "$1"
node engine/render.js "$1" ${2:+--check}
