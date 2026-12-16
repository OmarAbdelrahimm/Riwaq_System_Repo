#!/usr/bin/env python3
"""v4.1 clock (2026-12-16): L52 + L74 re-recorded calmer and L55 re-voiced (voice-03); same method as retime_v4.py,
generalised: a segment that holds re-voiced lines is shortened by cutting whole beats OR lengthened by repeating whole
beats (net change, at the most self-similar beat-aligned point inside the line with the largest change).
(original v4 docstring follows)
v4 clock (2026-12-15): L52 + L74 re-voiced (voice-03) → everything after them moves earlier.
Maps v3 times → v4 times from the two cue sheets (v3_snapshot/cue_sheet.json → phase1/cue_sheet.json),
line by line (start of first cue / end of last cue of each script line; linear inside a line).
Retimes the score plan (segment start/end/accents) WITHOUT regenerating Omar's approved score:
the files are copied from /tmp/e3/score_v3; only the two segments that contain a VO splice (s14 ⊃ L52, s20 ⊃ L74)
are shortened by cutting whole beats at the most self-similar beat-aligned point near the splice (60 ms equal-power
crossfade) — the rest of each file is sample-identical to v3. Run once; idempotent (reads only v3 inputs)."""
import json, os, shutil
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(HERE)
v3c = json.load(open(os.path.join(EP, "v3_snapshot", "cue_sheet.json"), encoding="utf-8"))
# v4.2 (2026-12-16): the music clock is frozen at v4.1. v4.2 only re-spaces VO INSIDE fixed endpoints (L53 s1 re-recorded,
# L55's repeated tail removed), so the score must stay sample-identical; reading the live cue sheet would move the s14/s15
# boundary onto the corrected L56 start and repeat a 2nd beat in s14 (Omar's approved music changed for no reason).
v4c = json.load(open(os.path.join(EP, "v41_snapshot", "cue_sheet.json"), encoding="utf-8"))
v3s = json.load(open(os.path.join(EP, "v3_snapshot", "score_plan_E3.json"), encoding="utf-8"))
SRC, DST = "/tmp/e3/score_v3", "/tmp/e3/score_v41"
def spans(cs):
    d = {}
    for c in cs:
        a, b = d.get(c["script_line"], (1e9, -1))
        d[c["script_line"]] = (min(a, c["start"]), max(b, c["end"]))
    return d
A, B = spans(v3c), spans(v4c)
knots = sorted({(A[l][0], B[l][0]) for l in A} | {(A[l][1], B[l][1]) for l in A})
X = np.array([k[0] for k in knots]); Y = np.array([k[1] for k in knots])
V3_END, V4_END = 826.57, json.load(open(os.path.join(EP, "phase1", "silence_plan.json")))["vo_end"]
def f(t):
    if t <= X[0]:
        return round(t, 3)
    if t >= X[-1]:
        return round(t - (V3_END - V4_END), 3)
    return round(float(np.interp(t, X, Y)), 3)
if __name__ == "__main__":
    os.makedirs(DST, exist_ok=True)
    out = dict(v3s, out_dir=DST, clock="v4.1 (L52+L55+L74 re-voiced; retime_v41.py)")
    segs = []
    for s in v3s["segments"]:
        n = dict(s, start=f(s["start"]), end=f(s["end"]) if s["id"] != "s21" else round(V4_END + 15, 3))
        if "accents" in s:
            n["accents"] = [f(a) for a in s["accents"]]
        segs.append(n)
        fn = f"score_{s['id']}_{s['mood']}.wav"
        old_len, new_len = s["end"] - s["start"], n["end"] - n["start"]
        LINES = {"s14": (52, 55), "s20": (74,)}
        beat = 60.0 / s["bpm"]
        if s["id"] in LINES and int(round(abs(old_len - new_len) / beat)) >= 1:
            x, sr = sf.read(os.path.join(SRC, fn), always_2d=True)
            cut = old_len - new_len; ins = cut < 0
            nb = int(round(abs(cut) / beat)); L = int(nb * beat * sr)
            # VO splice region: the re-voiced line with the largest duration change (v3 seconds, relative to segment start)
            line = max(LINES[s["id"]], key=lambda l: abs((B[l][1] - B[l][0]) - (A[l][1] - A[l][0])))
            r0, r1 = A[line][0] - s["start"], A[line][1] - s["start"]
            mono = x.mean(1); W = int(0.5 * sr)
            def spec(i):
                w = mono[i - W // 2: i + W // 2] * np.hanning(W)
                return np.log1p(np.abs(np.fft.rfft(w))[: W // 8])
            best = None
            for k in range(int(max(1, r0 / beat)), int(r1 / beat) + 1):
                i = int(k * beat * sr)
                if i + L + W >= len(mono) or i < W or (ins and i - L < W):
                    continue
                a, b = (spec(i - L), spec(i)) if ins else (spec(i), spec(i + L))
                sim = float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
                if best is None or sim > best[0]:
                    best = (sim, i)
            sim, i = best
            fx = int(0.06 * sr); ramp = np.sin(np.linspace(0, np.pi / 2, fx))[:, None]
            if ins:   # repeat the L samples before i: …x[i-L:i] x[i-L:i] x[i:]…
                head, tail = x[: i + fx // 2].copy(), x[i - L - fx // 2:].copy()
            else:
                head, tail = x[: i + fx // 2].copy(), x[i + L - fx // 2:].copy()
            xf = head[-fx:] * ramp[::-1] + tail[:fx] * ramp
            y = np.vstack([head[:-fx], xf, tail[fx:]])
            sf.write(os.path.join(DST, fn), y, sr, subtype="PCM_24")
            n["v41_edit"] = {"op": "insert" if ins else "cut", "at_s": round(i / sr, 3), "beats": nb, "len_s": round(L / sr, 3),
                             "needed_s": round(-cut, 3), "line": line, "spectral_similarity": round(sim, 3)}
            print(s["id"], n["v41_edit"])
        else:
            shutil.copy2(os.path.join(SRC, fn), os.path.join(DST, fn))
    out["segments"] = segs
    json.dump(out, open(os.path.join(HERE, "score_plan_E3.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    for a, b in zip(v3s["segments"], segs):
        print(a["id"], a["start"], "→", b["start"], "|", a["end"], "→", b["end"])
