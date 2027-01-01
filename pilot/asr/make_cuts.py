"""Cut the narration into segments at pauses (never mid-sentence).

Reads the silences in the input mp3 (ffmpeg silencedetect) and writes
pilot/asr/reference/cuts.json with faster-whisper clip_timestamps pairs
[start0, end0, start1, end1, ...]. Each cut is placed at the middle of the
chosen pause, aiming for segments of about TARGET seconds.

Usage: python pilot/asr/make_cuts.py pilot/asr/input/<file>.mp3
"""
import json
import os
import re
import subprocess
import sys

TARGET = 40.0      # preferred segment length, seconds
WINDOW = 12.0      # look this far either side of the target for a pause
MIN_PAUSE = 0.30   # shortest pause accepted as a cut point, seconds
NOISE_DB = -38


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def pauses(path):
    p = subprocess.run(
        [ffmpeg_exe(), "-hide_banner", "-i", path, "-af",
         f"silencedetect=noise={NOISE_DB}dB:d={MIN_PAUSE}", "-f", "null", "-"],
        capture_output=True, text=True)
    starts = [float(m) for m in re.findall(r"silence_start: ([\d.]+)", p.stderr)]
    ends = [float(m) for m in re.findall(r"silence_end: ([\d.]+)", p.stderr)]
    dur = re.findall(r"Duration: (\d+):(\d+):([\d.]+)", p.stderr)
    h, m, s = dur[0]
    total = int(h) * 3600 + int(m) * 60 + float(s)
    out = []
    for i, s0 in enumerate(starts):
        e0 = ends[i] if i < len(ends) else total
        out.append((s0, e0))
    return out, total


def main(path):
    sil, total = pauses(path)
    cuts, cur = [], 0.0
    while total - cur > TARGET + WINDOW:
        lo, hi = cur + TARGET - WINDOW, cur + TARGET + WINDOW
        cands = [(e - s, (s + e) / 2) for s, e in sil if s >= lo and e <= hi]
        if not cands:
            raise SystemExit(f"no pause between {lo:.1f} and {hi:.1f} s")
        # prefer the longest pause, then the one nearest the target
        best = max(cands, key=lambda c: (round(c[0], 1), -abs(c[1] - (cur + TARGET))))
        cuts.append(round(best[1], 3))
        cur = best[1]
    bounds = [0.0] + cuts + [round(total, 3)]
    flat = []
    for a, b in zip(bounds[:-1], bounds[1:]):
        flat += [a, b]
    out = {"input": os.path.basename(path), "duration": round(total, 3),
           "clip_timestamps": flat, "segments": [
               {"id": i + 1, "start": a, "end": b} for i, (a, b) in enumerate(zip(bounds[:-1], bounds[1:]))]}
    dest = os.path.join(os.path.dirname(__file__), "reference", "cuts.json")
    with open(dest, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    for seg in out["segments"]:
        print(seg["id"], f"{seg['start']:.2f}", f"{seg['end']:.2f}", f"{seg['end'] - seg['start']:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1])
