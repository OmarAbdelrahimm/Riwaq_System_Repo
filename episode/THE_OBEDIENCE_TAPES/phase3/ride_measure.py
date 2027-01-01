#!/usr/bin/env python3
"""Per-sentence loudness of the VO and music stems (input for ride_v4.py, and the after-ride check).
v4.1 (2026-12-16): re-written into the repo (the v4 measurement script lived in /tmp and was lost with the sandbox).
For every cue: [start, end, VO LUFS, music LUFS, SFX LUFS] measured on the stem segment (BS.1770 K-weighting via
pyloudnorm; segments shorter than 0.4 s are widened symmetrically to 0.4 s; digital silence → −99).
Usage: ride_measure.py <mix_dir> [suffix]   suffix "" → stem_vo/stem_music (writes ride_per_sentence.json)
                                            suffix "_ride" → stem_vo_ride/stem_music_ride (writes ride_after.json)
"""
import json, sys
import numpy as np, soundfile as sf, pyloudnorm as pyln
D = sys.argv[1]; SUF = sys.argv[2] if len(sys.argv) > 2 else ""
SR = 48000
cues = json.load(open("episode/THE_OBEDIENCE_TAPES/phase1/cue_sheet.json", encoding="utf-8"))
meter = pyln.Meter(SR)
files = {"vo": f"{D}/stem_vo{SUF}.wav", "music": f"{D}/stem_music{SUF}.wav", "sfx": f"{D}/stem_sfx.wav"}
def lufs(path, a, b):
    if b - a < 0.4:
        m = (a + b) / 2; a, b = m - 0.2, m + 0.2
    x = sf.read(path, start=max(0, int(a * SR)), stop=int(b * SR), always_2d=True, dtype="float64")[0]
    if not np.any(x):
        return -99.0
    v = meter.integrated_loudness(x)
    return round(float(v), 2) if np.isfinite(v) else -99.0
out = []
for c in cues:
    out.append([round(c["start"], 3), round(c["end"], 3)] + [lufs(files[k], c["start"], c["end"]) for k in ("vo", "music", "sfx")])
name = "ride_per_sentence.json" if SUF == "" else "ride_after.json"
json.dump(out, open(f"{D}/{name}", "w"), indent=0)
d = np.array([o[2] - o[3] for o in out])
vo = np.array([o[2] for o in out]); sx = np.array([o[2] - o[4] for o in out])
worst = sorted(out, key=lambda o: o[2] - o[3])[:5]
print(f"{name}: VO−music median {np.median(d):.1f} LU, min {d.min():.1f}, <10 LU: {int((d < 10).sum())} | "
      f"VO median {np.median(vo):.1f} (p5 {np.percentile(vo, 5):.1f}, p95 {np.percentile(vo, 95):.1f}) | "
      f"SFX within 6 LU of VO: {int((sx < 6).sum())}")
print("worst:", [(o[0], round(o[2] - o[3], 1)) for o in worst])
