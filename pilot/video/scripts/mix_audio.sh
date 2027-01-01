#!/usr/bin/env bash
# Riwaq EP1 full episode: narration + music bed, then loudness to -14 LUFS / -1 dBTP (two-pass loudnorm).
# Inputs (not in Git unless noted):
#   ../asr/input/ruwaq-full-narration.mp3   narration master, 329.99 s, mono 24 kHz
#   music/ibn-al-noor.mp3, music/desert-city.mp3   (committed; CC BY 4.0, Kevin MacLeod, incompetech.com)
# Music plan (chapter starts from storyboard_timing.json):
#   ch1 0.00-79.54   Ibn Al-Noor   track 0.00-79.54
#   ch2 79.54-138.28 Desert City   track 0.00-58.74
#   ch3 138.28-199.10 Ibn Al-Noor  track 79.54-140.36
#   ch4 199.10-274.41 Desert City  track 0.00-75.31
#   ch5 274.41-329.99 Ibn Al-Noor  track 140.36-195.94
# Gains: music integrated loudness set to narration (-17.3 LUFS) minus 20 dB = -37.3 LUFS.
#   Ibn Al-Noor measured -11.6 LUFS -> gain -25.7 dB; Desert City measured -12.4 LUFS -> gain -24.9 dB.
# Usage: scripts/mix_audio.sh <silent.mp4> <out.mp4>
set -euo pipefail
FF=${FF:-/home/user/hejaz_work/venv-tools/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2}
VIDEO=${1:?silent mp4}
OUT=${2:?output mp4}
NARR=../asr/input/ruwaq-full-narration.mp3
IBN=music/ibn-al-noor.mp3
DES=music/desert-city.mp3
WORK=out/audio; mkdir -p "$WORK"
MIX=$WORK/mix_pass0.wav
FADE=1

seg() { # input, trim_start, trim_end, delay_ms, gain_db, out_index
  local src=$1 s=$2 e=$3 d=$4 g=$5
  local len; len=$(python3 -c "print(round($e-$s,3))")
  echo "[$src]atrim=start=$s:end=$e,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=$FADE,afade=t=out:st=$(python3 -c "print(round($len-$FADE,3))"):d=$FADE,volume=${g}dB,adelay=${d}|${d}[s$6]"
}

GRAPH="[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=0dB[n];"
GRAPH+="$(seg 1 0 79.54 0 -25.7 1);"
GRAPH+="$(seg 2 0 58.74 79540 -24.9 2);"
GRAPH+="$(seg 1 79.54 140.36 138280 -25.7 3);"
GRAPH+="$(seg 2 0 75.31 199100 -24.9 4);"
GRAPH+="$(seg 1 140.36 195.94 274410 -25.7 5);"
GRAPH+="[s1][s2][s3][s4][s5]amix=inputs=5:normalize=0,atrim=end=329.99[m];"
GRAPH+="[n][m]amix=inputs=2:normalize=0:weights=1 1,atrim=end=330,aresample=48000[mix]"

"$FF" -hide_banner -y -i "$NARR" -stream_loop 0 -i "$IBN" -i "$DES" \
  -filter_complex "$GRAPH" -map "[mix]" -c:a pcm_s24le "$MIX"

# pass 1: measure
M=$("$FF" -hide_banner -nostats -i "$MIX" -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
read -r MI MTP MLRA MTH MOFF <<<"$(python3 - "$M" <<'PY'
import json,sys
d=json.loads(sys.argv[1])
print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])
PY
)"
LN="loudnorm=I=-14:TP=-1:LRA=11:measured_I=$MI:measured_TP=$MTP:measured_LRA=$MLRA:measured_thresh=$MTH:offset=$MOFF:linear=true"
"$FF" -hide_banner -y -i "$VIDEO" -i "$MIX" \
  -filter_complex "[1:a]$LN,alimiter=limit=0.85:attack=5:release=50:level=disabled,aresample=48000[a]" -map 0:v -map "[a]" \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 -t 330 -movflags +faststart "$OUT"
echo "measured before loudnorm: I=$MI TP=$MTP LRA=$MLRA"
