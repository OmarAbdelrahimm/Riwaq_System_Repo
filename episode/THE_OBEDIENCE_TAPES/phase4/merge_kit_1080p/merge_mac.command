#!/bin/bash
# Riwaq E3 v4.2 — lossless merge of the 6 x 1080p parts into one master file (macOS / Linux).
# Video: the (video-only) parts are joined bit-for-bit. Audio: taken whole from E3_v4.2_MIX_master.m4a (the approved mix),
# so there is no AAC-priming re-alignment and no offset at all. Nothing is re-encoded.
cd "$(dirname "$0")" || exit 1
OUT="E3_v4.2_1080p_MASTER.mp4"; AUD="E3_v4.2_MIX_master.m4a"; N=6
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg is not installed. Install it with:  brew install ffmpeg"; read -r -p "Press Enter to close"; exit 1
fi
: > parts_list.txt
for i in $(seq -f %02g 0 $((N - 1))); do
  f="E3_v4.2_1080p_part$i.mp4"
  if [ ! -f "$f" ]; then echo "Missing $f — put all $N parts in this folder."; rm -f parts_list.txt; read -r -p "Press Enter to close"; exit 1; fi
  echo "file '$f'" >> parts_list.txt
done
if [ ! -f "$AUD" ]; then echo "Missing $AUD — put it in this folder too."; rm -f parts_list.txt; read -r -p "Press Enter to close"; exit 1; fi
echo "Merging $N parts + $AUD → $OUT (lossless, ~1 minute)…"
if ffmpeg -nostdin -v error -y -f concat -safe 0 -auto_convert 0 -i parts_list.txt -i "$AUD" -map 0:v -map 1:a -c copy -movflags +faststart "$OUT"; then
  rm -f parts_list.txt
  echo "Done: $OUT  (expected length 14:01.67, 503,897,534 bytes)"
else
  echo "Merge FAILED."
fi
read -r -p "Press Enter to close"
