#!/usr/bin/env bash
# E3 master, streamed (no whole-mix-in-RAM): 5 stems (ridden VO + ridden music + SFX + ambience + room tone) → one gain
# stage → alimiter (sample-peak ceiling) → 48 kHz WAV, then AAC 192k. No loudnorm (it stalls at ≈ −14.5).
# v4.1 (2026-12-16): re-written into the repo (the v4 script lived in /tmp and was lost). Same chain: G dB + ceiling −1.8 dBFS.
# Usage: master_v41.sh <mix_dir> <G_dB>
set -euo pipefail
D=$1; G=$2; FF=${FFMPEG:-/tmp/ffmpeg}
LIM=$(python3 -c "print(round(10**(-1.8/20),5))")
$FF -v error -y -i $D/stem_vo_ride.wav -i $D/stem_music_ride.wav -i $D/stem_sfx.wav -i $D/stem_amb.wav -i $D/stem_room.wav \
  -filter_complex "[0][1][2][3][4]amix=inputs=5:duration=longest:normalize=0,volume=${G}dB,alimiter=limit=${LIM}:attack=5:release=50:level=disabled[m]" \
  -map "[m]" -ar 48000 -c:a pcm_s24le $D/mix_master_v41_48k.wav
$FF -v error -y -i $D/mix_master_v41_48k.wav -c:a aac -b:a 192k -ar 48000 $D/mix_v41.m4a
for f in mix_master_v41_48k.wav mix_v41.m4a; do
  echo "== $f"; $FF -nostats -i $D/$f -af ebur128=peak=true -f null - 2>&1 | grep -A20 Summary | grep -E "I:|LRA:|Peak:" | tr -s ' '
done
