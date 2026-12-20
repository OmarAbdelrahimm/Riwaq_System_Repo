#!/usr/bin/env bash
# Study a reference video with Popost + Cinetic in one pass (Riwaq, 2026-12-20).
#
#   bash scripts/ref_study.sh <reference.mp4> <out-dir> [language]      e.g. ... ref.mp4 /tmp/study/ref1 ar
#
# Writes, under <out-dir>:
#   popost/          `popost video describe`: REFERENCE.md, timeline.md, shots/NN.md + frames, transitions, measure.json,
#                    and the spoken words with times (local Whisper through POPOST_ASR_CMD; no account, no charge)
#   transcript.json  `popost video transcript` (word times in source frames)
#   look/            `popost video look`: three frames of every shot + one sheet per shot
#   pace.json        Cinetic `tempo.py`: changed area per half second, passages to inspect
#   cadence.txt      Cinetic `review.py`-style probe of the file (size, rate, frames, sound)
#   STUDY.md         a short index of the above for the agent and the owner
#
# Reading only: nothing is generated, uploaded or charged. On-screen text (OCR) is left out: no Arabic-capable text
# reader is installable here. Measurements are evidence, not a verdict; the frames are what count.
set -euo pipefail
[[ $# -ge 2 ]] || { echo "usage: $0 <reference.mp4> <out-dir> [language]" >&2; exit 2; }
REF=$(readlink -f "$1"); OUT=$2; LANG_ARG=${3:-}
[[ -f "$REF" ]] || { echo "no such file: $REF" >&2; exit 2; }
[[ -f /tmp/popost-env.sh ]] || bash "$(dirname "$0")/setup_media_tools.sh" >/dev/null
. /tmp/popost-env.sh
mkdir -p "$OUT"; OUT=$(readlink -f "$OUT")
S=~/.agents/skills/cinetic-studio/scripts

echo "[1/5] probe"
/tmp/ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels \
  -of default=nw=1 "$REF" > "$OUT/cadence.txt"

echo "[2/5] transcript (local Whisper)"
TARGS=(); [[ -n "$LANG_ARG" ]] && TARGS=(--language "$LANG_ARG")
popost video transcript "$REF" --out "$OUT/transcript.json" "${TARGS[@]}" > "$OUT/transcript.log" 2>&1 || echo "  transcript failed (see transcript.log)"

# Popost describe decodes every frame at 256x144 and refuses above ~600 MB (about 5,500 frames). A long reference is
# measured on a lower-fps copy: fps = 5500 / duration, capped at 30, floor 2. Cuts and transitions stay visible; the
# speech and pace use the original file. --no-speech/--no-sound-analysis keep describe local and free (no credits).
VREF="$REF"
DUR=$(/tmp/ffprobe -v error -show_entries format=duration -of csv=p=0 "$REF" | cut -d. -f1)
FPS=$(( 5500 / (${DUR:-1} > 0 ? ${DUR:-1} : 1) ))
(( FPS > 30 )) && FPS=30
(( FPS < 2 )) && FPS=2
if (( FPS < 30 )); then
  VREF="$OUT/ref_${FPS}fps.mp4"
  [[ -f "$VREF" ]] || /tmp/ffmpeg -v error -y -i "$REF" -map 0:v:0 -map 0:a:0? -vf fps=$FPS -c:v libx264 -preset veryfast -crf 23 -c:a copy "$VREF"
  echo "  long reference (${DUR}s): shots measured on a ${FPS} fps copy"
fi

echo "[3/5] Popost describe (shots, motion, transitions, sound)"
popost video describe "$VREF" --out "$OUT/popost" --no-speech --no-sound-analysis > "$OUT/describe.log" 2>&1 || echo "  describe failed (see describe.log)"

echo "[4/5] Popost look (frames of every shot)"
popost video look "$VREF" --reference-dir "$OUT/popost" --out "$OUT/look" > "$OUT/look.log" 2>&1 \
  || popost video look "$VREF" --out "$OUT/look" > "$OUT/look.log" 2>&1 || echo "  look failed (see look.log)"

echo "[5/5] Cinetic pace"
cinetic-py "$S/tempo.py" "$REF" --out "$OUT/pace.json" --tail 1 2>&1 | grep -vi fontconfig > "$OUT/pace.txt" || echo "  tempo failed"

/tmp/venv/bin/python - "$OUT" "$REF" <<'PY'
import json, os, sys
out, ref = sys.argv[1], sys.argv[2]
def load(p):
    try:
        return json.load(open(os.path.join(out, p), encoding="utf-8"))
    except Exception:
        return None
lines = [f"# Study of `{os.path.basename(ref)}`", "", "## File", "```", open(os.path.join(out, "cadence.txt")).read().strip(), "```"]
t = load("transcript.json")
if t and t.get("words"):
    words = t["words"]
    text = " ".join(w.get("text", "").strip() for w in words)
    lines += ["", f"## Speech ({len(words)} words, language {t.get('language')}, Whisper-small; a second ear, not listening)", "", text[:3000]]
else:
    lines += ["", "## Speech", "", "none found or transcript failed (transcript.log)"]
lines += ["", "## Shots and motion (Popost)", ""]
if os.path.exists(os.path.join(out, "popost", "timeline.md")):
    lines += ["See popost/REFERENCE.md and popost/timeline.md; open popost/opening.jpg, popost/shots/NN-frames.jpg, popost/transitions/*.jpg.", "", open(os.path.join(out, "popost", "timeline.md"), encoding="utf-8").read()[:4000]]
else:
    lines += ["describe failed (describe.log)"]
lines += ["", "## Pace (Cinetic tempo)", "```", open(os.path.join(out, "pace.txt")).read().strip() if os.path.exists(os.path.join(out, "pace.txt")) else "", "```",
          "", "Left out: on-screen text (no Arabic OCR here). Measurements can be wrong; the frames win."]
open(os.path.join(out, "STUDY.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
print(os.path.join(out, "STUDY.md"))
PY
