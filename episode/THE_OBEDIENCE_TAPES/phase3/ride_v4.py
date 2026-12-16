#!/usr/bin/env python3
"""v4 per-sentence ride (2026-12-15), applied to the mix_doc stems before the master stage.
  music: under every sentence where VO − music < 11 LU, the music comes down by the difference (max 6 dB);
         0.25 s cosine ramps, starting 0.2 s before the first word; rides closer than 0.9 s are merged (no pumping).
  vo:    sentences quieter than −18.5 LUFS (stem level) are lifted toward −17.5, max +2 dB, same ramps
         (phone clarity; the performance is not compressed — whole-sentence gain only).
Input: <mix_dir>/stem_*.wav + ride_per_sentence.json (from the measurement pass). Output: stem_music_ride.wav, stem_vo_ride.wav, ride_log.json."""
import json, sys, numpy as np, soundfile as sf
D = sys.argv[1]; SR = 48000
cues = json.load(open("episode/THE_OBEDIENCE_TAPES/phase1/cue_sheet.json", encoding="utf-8"))
meas = {round(o[0], 3): o for o in json.load(open(f"{D}/ride_per_sentence.json"))}
mus_r, vo_r = [], []
for c in cues:
    o = meas.get(round(c["start"], 3))
    if not o: continue
    lv, lm = o[2], o[3]
    if lv - lm < 11: mus_r.append([c["start"] - 0.2, c["end"] + 0.15, -min(6.0, 11 - (lv - lm)), c["start"]])
    if lv < -18.5: vo_r.append([c["start"] - 0.05, c["end"] + 0.05, min(2.0, -17.5 - lv), c["start"]])
def merge(rs):
    rs = sorted(rs); out = []
    for r in rs:
        if out and r[0] - out[-1][1] < 0.9 and (r[2] < 0) == (out[-1][2] < 0):
            out[-1][1] = r[1]; out[-1][2] = min(out[-1][2], r[2]) if r[2] < 0 else max(out[-1][2], r[2])
        else: out.append(list(r))
    return out
mus_r, vo_r = merge(mus_r), merge(vo_r)
def apply(src, dst, rides, ramp=0.25):
    info = sf.info(src); n = info.frames
    env_db = np.zeros(n, np.float32)
    for a, b, g, _ in rides:
        i0, i1 = int(a * SR), int(b * SR); r = int(ramp * SR)
        seg = np.full(i1 - i0 + 2 * r, g, np.float32)
        seg[:r] = g * 0.5 * (1 - np.cos(np.linspace(0, np.pi, r))); seg[-r:] = seg[:r][::-1]
        lo = max(0, i0 - r); hi = min(n, i1 + r); s0 = lo - (i0 - r)
        env_db[lo:hi] = np.minimum(env_db[lo:hi], seg[s0:s0 + hi - lo]) if g < 0 else np.maximum(env_db[lo:hi], seg[s0:s0 + hi - lo])
    with sf.SoundFile(dst, "w", SR, info.channels, "PCM_24") as w:
        for k in range(0, n, SR * 30):
            x = sf.read(src, start=k, stop=min(n, k + SR * 30), always_2d=True, dtype="float32")[0]
            w.write(x * (10 ** (env_db[k:k + len(x)] / 20))[:, None])
apply(f"{D}/stem_music.wav", f"{D}/stem_music_ride.wav", mus_r)
apply(f"{D}/stem_vo.wav", f"{D}/stem_vo_ride.wav", vo_r)
json.dump({"music_rides": [[round(a, 2), round(b, 2), round(g, 1)] for a, b, g, _ in mus_r],
           "vo_rides": [[round(a, 2), round(b, 2), round(g, 1)] for a, b, g, _ in vo_r]}, open(f"{D}/ride_log.json", "w"), indent=0)
print(f"music rides {len(mus_r)}, vo lifts {len(vo_r)}")
