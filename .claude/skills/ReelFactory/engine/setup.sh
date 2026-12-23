#!/usr/bin/env bash
# Fetches the voice, caption-timing model and fonts into .cache (about 500 MB). Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p .cache/fonts .cache/asr; cd .cache
get(){ [ -s "$2" ] || { curl -sfL --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"; }; }
K=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
M=sherpa-onnx-nemo-parakeet_tdt_ctc_110m-en-36000-int8
font(){ [ -s "fonts/$2.woff2" ] || { d=$(mktemp -d); curl -sfL "$(npm view "@fontsource-variable/$1@5.3.2" dist.tarball)" | tar xz -C "$d"; cp "$d/package/files/$1-latin-wght-normal.woff2" "fonts/$2.woff2"; rm -r "$d"; }; }
asr(){ [ -s asr/$M/model.int8.onnx ] || { get https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$M.tar.bz2 asr.tar.bz2; tar xjf asr.tar.bz2 -C asr --no-same-owner; rm asr.tar.bz2; }; }
py(){ [ -x venv/bin/python ] || python3 -m venv venv; venv/bin/pip -q install --disable-pip-version-check kokoro-onnx sherpa-onnx soundfile; }
pids=()
get $K/kokoro-v1.0.onnx kokoro.onnx & pids+=($!)
get $K/voices-v1.0.bin voices.bin & pids+=($!)
asr & pids+=($!)
font inter main & pids+=($!)
font source-serif-4 accent & pids+=($!)
py & pids+=($!)
for p in "${pids[@]}"; do wait "$p"; done
echo "ReelFactory ready"
