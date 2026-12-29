#!/usr/bin/env bash
# Renders the Golden Bliss film: 3D layer in parallel chunks, then words + sound on top.
#   scripts/render_golden.sh [3d|words|all] [samples]      (SCALE=2 is 4K, SCALE=1 is 1080p)
set -euo pipefail
cd "$(dirname "$0")/.."
what=${1:-all}; export SAMPLES=${2:-10} SCALE=${SCALE:-2}; export OUT=$PWD/out/golden-x$SCALE; mkdir -p "$OUT"
CUTS=(0 53 134 217 325 471); STEP=11      # same cuts as engine.ts; chunks restart at the founder and island beats
export COMMON="--gl=swangle --timeout=240000 --log=error ${CHROME:+--browser-executable=$CHROME}"
npx remotion bundle src/index.ts --out-dir "$OUT/bundle" --log=error >/dev/null
if [ "$what" != words ]; then
  # existing chunks are kept: delete out/golden-x2/part_NNNN.mp4 for the frames you changed
  chunk() { local a=$1 b=$2 f; f=$(printf 'part_%04d' "$a"); [ -f "$OUT/$f.mp4" ] && return 0
    npx remotion render "$OUT/bundle" GoldenFilm3D "$OUT/$f.tmp.mp4" --frames="$a-$b" --concurrency=1 --image-format=png --crf=8 --muted --props="{\"samples\":$SAMPLES,\"scale\":$SCALE}" --scale=$SCALE $COMMON && mv "$OUT/$f.tmp.mp4" "$OUT/$f.mp4" && echo "done $a-$b"; }
  export -f chunk
  for span in "${CUTS[0]} ${CUTS[3]}" "${CUTS[3]} ${CUTS[4]}" "${CUTS[4]} ${CUTS[5]}"; do read -r from to <<< "$span"
    for ((a = from; a < to; a += STEP)); do echo "$a $((a + STEP < to ? a + STEP - 1 : to - 1))"; done
  done | xargs -P"$(nproc)" -L1 bash -c 'chunk $0 $1'
  for f in "$OUT"/part_*.mp4; do echo "file '$f'"; done > "$OUT/list.txt"
  ffmpeg -v error -y -f concat -safe 0 -i "$OUT/list.txt" -c copy public/golden/film3d.mp4
fi
if [ "$what" != 3d ]; then
  npx remotion bundle src/index.ts --out-dir "$OUT/bundle" --log=error >/dev/null   # pick up the new 3D layer
  npx remotion render "$OUT/bundle" GoldenBliss renders/golden-bliss-4k.mp4 --scale=$SCALE --crf=17 --image-format=png --pixel-format=yuv420p --color-space=bt709 $COMMON
fi
