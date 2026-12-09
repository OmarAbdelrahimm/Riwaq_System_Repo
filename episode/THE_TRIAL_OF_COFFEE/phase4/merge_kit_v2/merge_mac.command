#!/bin/bash
# Riwaq E2 — lossless merge of the 9 x 1080p parts into one master file (macOS / Linux).
# Video is copied bit-for-bit; audio is copied and re-aligned by 1024 samples (AAC priming) — no re-encode.
cd "$(dirname "$0")" || exit 1
OUT="E2_v2_FINAL_1080p_MASTER.mp4"
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg is not installed. Install it with:  brew install ffmpeg"; read -r -p "Press Enter to close"; exit 1
fi
: > parts_list.txt
for i in 00 01 02 03 04 05 06 07 08; do
  f="E2_v2_FINAL_1080p_part$i.mp4"
  if [ ! -f "$f" ]; then echo "Missing $f — put all 9 parts in this folder."; rm -f parts_list.txt; read -r -p "Press Enter to close"; exit 1; fi
  echo "file '$f'" >> parts_list.txt
done
echo "Merging 9 parts → $OUT (lossless, ~1 minute)…"
if ffmpeg -v error -y -f concat -safe 0 -i parts_list.txt -itsoffset -0.021333 -f concat -safe 0 -i parts_list.txt \
     -map 0:v -map 1:a -c copy -movflags +faststart "$OUT"; then
  rm -f parts_list.txt
  echo "Done: $OUT  (expected length 12:25)"
  ffprobe -v error -show_entries format=duration -of default=nw=1 "$OUT" 2>/dev/null
else
  echo "Merge FAILED."
fi
read -r -p "Press Enter to close"
