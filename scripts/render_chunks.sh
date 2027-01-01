#!/usr/bin/env bash
# Resumable chunked Remotion render (survives sandbox restarts: finished chunks are kept and skipped).
#   scripts/render_chunks.sh <composition> <total_frames> <chunk_frames> <out_dir> [extra remotion flags...]
# e.g. scripts/render_chunks.sh E3Final 25247 2100 exports/E3_1080p_chunks --crf=20
# Each chunk renders to cNN.part.mp4 and is renamed to cNN.mp4 only when complete (frame count verified).
# After all chunks: concat (stream copy) → <out_dir>/ALL_muted.mp4. Re-run the same command to resume.
# Needs: bundle at $BUNDLE (default /tmp/e3s/bundle), chromium at /tmp/chromium, ffmpeg at $FFMPEG (default /tmp/ffmpeg).
set -euo pipefail
COMP=$1; TOTAL=$2; CH=$3; OUT=$4; shift 4
BUNDLE=${BUNDLE:-/tmp/e3s/bundle}; FF=${FFMPEG:-/tmp/ffmpeg}
mkdir -p "$OUT"
n=$(( (TOTAL + CH - 1) / CH ))
frames_of() { "$FF" -i "$1" -map 0:v:0 -c copy -f null - 2>&1 | grep -oE 'frame= *[0-9]+' | tail -1 | grep -oE '[0-9]+'; }
for ((i = 0; i < n; i++)); do
  a=$(( i * CH )); b=$(( a + CH - 1 )); (( b >= TOTAL )) && b=$(( TOTAL - 1 ))
  f=$(printf "%s/c%02d.mp4" "$OUT" "$i"); want=$(( b - a + 1 ))
  if [[ -f "$f" ]] && [[ "$(frames_of "$f")" == "$want" ]]; then echo "skip $f ($want frames)"; continue; fi
  echo "render chunk $i: frames $a-$b → $f"
  LD_LIBRARY_PATH=/tmp/al/lib:/tmp nice npx remotion render "$BUNDLE" "$COMP" "${f%.mp4}.part.mp4" \
    --frames="$a-$b" --concurrency=2 --muted --browser-executable=/tmp/chromium --log=error "$@"
  got=$(frames_of "${f%.mp4}.part.mp4")
  [[ "$got" == "$want" ]] || { echo "chunk $i has $got frames, expected $want"; exit 1; }
  mv "${f%.mp4}.part.mp4" "$f"
done
ls "$OUT"/c[0-9][0-9].mp4 | sed "s|^$OUT/|file '|; s|$|'|" > "$OUT/list.txt"
"$FF" -v error -y -f concat -safe 0 -i "$OUT/list.txt" -c copy "$OUT/ALL_muted.mp4"
echo "ALLDONE $OUT/ALL_muted.mp4 frames=$(frames_of "$OUT/ALL_muted.mp4")"
