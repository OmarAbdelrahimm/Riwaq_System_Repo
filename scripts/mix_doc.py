#!/usr/bin/env python3
"""mix_doc.py — documentary mix from a JSON mix plan (VO-first, 3 layers).

Layers: VO  ·  music beds (per chapter)  ·  spot SFX  ·  ambience
Rules implemented (Riwaq documentary spec):
  * VO normalised to brand vo_lufs (-16 LUFS) before mixing.
  * Each music cue is level-matched on a 30-s excerpt so that, UNDER the voice,
    the bed sits at `bed_lufs` (default -27, allowed -24…-31); in VO gaps longer
    than `gap_min_s` it rises by `duck_db` (6–12 dB) → "raise only in VO gaps".
  * Ducking is deterministic (VO activity from silencedetect, 120 ms attack,
    450 ms release), not a pumping compressor.
  * Music bus EQ dip centred 3 kHz (2–4 kHz voice-presence band), -3.5 dB, Q 1.
  * Pre-reveal silences: music+ambience fade to silence `dur` seconds before a
    reveal (0.5–1 s) and come back with the hit (the hit itself is an SFX cue).
  * SFX: whoosh cues start `lead_ms` (10–20 ms) BEFORE the cut time; each SFX is
    peak-normalised to its `peak_db` (whoosh -18…-12 dBFS). One SFX per event.
  * Final: two-pass loudnorm to -14 LUFS integrated, true peak -1.5 dBTP, 48 kHz.
  v3 director pass (2026-12-15, DIRECTOR_PASS.md §3–§5) — all opt-in, old plans render unchanged:
  * typed silences  {"at", "dur", "kind": breath|beat|held}: breath = music −6 dB; beat = music + ambience + spots
    out, room tone stays; held = everything out but the room-tone floor. Eased (raised-cosine) exit before the
    gap and an eased return over `ret_frames` (4–8 frames @30) back to — never above — the previous level.
  * "room_tone": {"lufs": −44} — a continuous synthetic room floor (band-limited pink noise, 60–2.5 kHz), so a
    designed silence never drops to digital black (no span < −60 dBFS for > 3 s).
  * SFX "fade_in" (s) as well as "fade_out"; "duck_amb_db" on a hit ducks the ambience under it for 0.6 s.
  * "master": "limiter" → one gain stage + alimiter (−2 dBTP ceiling), no loudnorm/dynaudnorm on the bus.
  * Writes stems (vo/music/sfx/amb) for the editable project + mix_report.json.
  * "music_zones" (E4 v2): [{"a", "b", "db", "fade"}] — the music held lower over a span (eased in/out).

Plan schema (JSON):
{
  "vo": "path/vo.wav", "out_dir": "mix/",
  "bed_lufs": -27, "duck_db": 9, "gap_min_s": 0.8,
  "music": [{"file": "...", "start": 0.0, "end": 95.0, "src_offset": 12.0,
             "fade_in": 0.3, "fade_out": 2.5, "trim_db": 0, "label": "ch1"}],
  "ambience": [{"file": "...", "start": 30, "end": 60, "lufs": -38, "fade": 1.5}],
  "sfx": [{"file": "...", "at": 12.40, "kind": "whoosh", "peak_db": -15, "lead_ms": 15}],
  "silences": [{"at": 241.2, "dur": 0.8}],
  "target_lufs": -14, "true_peak": -1.5
}
Usage: FFMPEG=/tmp/ffmpeg python scripts/mix_doc.py plan.json
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from doclib import FF, run, decode, write_wav, loudness, silences, db, duration  # noqa: E402

SR = 48000


def env_from_segments(n, segs, attack=0.12, release=0.45):
    """1.0 inside segments, 0.0 outside, with linear attack/release ramps (samples)."""
    e = np.zeros(n, dtype=np.float32)
    for a, b in segs:
        i0, i1 = max(0, int(a * SR)), min(n, int(b * SR))
        if i1 > i0:
            e[i0:i1] = 1.0
    # ramps: smooth rising edges with attack, falling with release
    out = e.copy()
    ra, rr = max(1, int(attack * SR)), max(1, int(release * SR))
    d = np.diff(np.concatenate([[0.0], e]))
    for i in np.where(d > 0)[0]:
        j0 = max(0, i - ra)
        out[j0:i] = np.maximum(out[j0:i], np.linspace(0, 1, i - j0, endpoint=False))
    for i in np.where(d < 0)[0]:
        j1 = min(n, i + rr)
        out[i:j1] = np.maximum(out[i:j1], np.linspace(1, 0, j1 - i, endpoint=False))
    return out


def fade(x, fi, fo):
    n = len(x)
    a, b = min(n, int(fi * SR)), min(n, int(fo * SR))
    if a > 0:
        x[:a] *= np.linspace(0, 1, a)[:, None]
    if b > 0:
        x[n - b:] *= np.linspace(1, 0, b)[:, None]
    return x


def place(bus, clip, at):
    i0 = int(round(at * SR))
    if i0 < 0:
        clip = clip[-i0:]
        i0 = 0
    i1 = min(len(bus), i0 + len(clip))
    if i1 > i0:
        bus[i0:i1] += clip[: i1 - i0]


def eq_dip(x, f=3000, g=-3.5, q=1.0):
    tmp_in, tmp_out = "/tmp/_mix_eq_in.wav", "/tmp/_mix_eq_out.wav"
    write_wav(tmp_in, x, SR, 32)
    r = run(["-v", "error", "-y", "-i", tmp_in, "-af", f"equalizer=f={f}:t=q:w={q}:g={g}", "-c:a", "pcm_f32le", tmp_out])
    if r.returncode:
        raise RuntimeError(r.stderr[-400:])
    return decode(tmp_out, SR, 2)


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    out = plan.get("out_dir", "mix")
    os.makedirs(out, exist_ok=True)
    bed_lufs = plan.get("bed_lufs", -27.0)
    duck = plan.get("duck_db", 9.0)
    gap_min = plan.get("gap_min_s", 0.8)
    report = {"plan": os.path.abspath(sys.argv[1]), "cues": []}

    # ── VO ──────────────────────────────────────────────────────────────
    vo = decode(plan["vo"], SR, 2)
    n = len(vo) + int(plan.get("tail_s", 3.0) * SR)
    vo = np.vstack([vo, np.zeros((n - len(vo), 2), np.float32)])
    # optional hard VO end (e.g. a cut closing line): mute everything after vo_end with a 40 ms fade
    vo_end = plan.get("vo_end")
    if vo_end is not None:
        e, f = int(vo_end * SR), int(0.04 * SR)
        vo[e:] = 0.0
        vo[max(0, e - f):e] *= np.linspace(1, 0, min(f, e))[:, None]
    vl = loudness(data=vo)["I"]
    vo *= db(plan.get("vo_lufs", -16.0) - vl)
    report["vo_lufs_in"] = vl
    # VO activity (speech) and gaps
    sil = silences(plan["vo"], -38, gap_min)
    T = len(vo) / SR
    speech, t = [], 0.0
    for a, b in sil:
        if a > t:
            speech.append((t, a))
        t = b
    vo_len = min(duration(plan["vo"]), vo_end) if vo_end is not None else duration(plan["vo"])
    speech = [(a, min(b, vo_len)) for a, b in speech if a < vo_len]
    if t < vo_len:
        speech.append((t, vo_len))
    duck_env = env_from_segments(n, speech)  # 1 = voice present
    music_gain_env = db(-duck) * duck_env + 1.0 * (1 - duck_env)  # in gaps → +duck relative

    # pre-reveal silences (music + ambience); typed silences (v3) get their own envelopes
    hole = np.ones(n, dtype=np.float32)
    hole_amb = np.ones(n, dtype=np.float32)
    hole_sfx = np.ones(n, dtype=np.float32)
    fps_ret = plan.get("ret_frames", 6) / 30.0

    def ease_gap(env, a, b, floor, exit_s=0.18, ret_s=None):
        ret_s = fps_ret if ret_s is None else ret_s
        """env := min(env, curve) — eased dip to `floor` over [a, b], raised-cosine in and out."""
        i0, i1 = max(0, int(a * SR)), min(n, int(b * SR))
        e0, r1 = max(0, i0 - int(exit_s * SR)), min(n, i1 + int(ret_s * SR))
        cur = np.ones(r1 - e0, dtype=np.float32)
        k_in = i0 - e0
        if k_in > 0:
            cur[:k_in] = floor + (1 - floor) * 0.5 * (1 + np.cos(np.linspace(0, np.pi, k_in)))
        cur[k_in:k_in + (i1 - i0)] = floor
        k_out = r1 - i1
        if k_out > 0:
            cur[-k_out:] = floor + (1 - floor) * 0.5 * (1 - np.cos(np.linspace(0, np.pi, k_out)))
        env[e0:r1] = np.minimum(env[e0:r1], cur)

    typed = [s for s in plan.get("silences", []) if s.get("kind")]
    for s in typed:
        a, b = s["at"] - s["dur"], s["at"]
        r = s["ret_frames"] / 30.0 if "ret_frames" in s else None
        if s["kind"] == "breath":
            ease_gap(hole, a, b, db(-6.0), ret_s=r)
        elif s["kind"] == "beat":
            ease_gap(hole, a, b, 0.0, ret_s=r)
            ease_gap(hole_amb, a, b, 0.0, ret_s=r)
            ease_gap(hole_sfx, a, b, 0.0, exit_s=0.05, ret_s=r)
        elif s["kind"] == "held":
            ease_gap(hole, a, b, 0.0, exit_s=0.35, ret_s=r)
            ease_gap(hole_amb, a, b, 0.0, exit_s=0.35, ret_s=r)
            ease_gap(hole_sfx, a, b, 0.0, exit_s=0.05, ret_s=r)
    # "music_zones" (opt-in, E4 v2): [{"a": s, "b": s, "db": -4, "fade": 1.5}] — hold the music bus `db` lower over
    # [a, b] with raised-cosine ramps of `fade` s on both sides (e.g. under a source card or a careful caveat).
    for z in plan.get("music_zones", []):
        ease_gap(hole, z["a"], z["b"], db(z["db"]), exit_s=z.get("fade", 1.5), ret_s=z.get("fade", 1.5))
    for s in [s for s in plan.get("silences", []) if not s.get("kind")]:
        a, d = s["at"] - s.get("dur", 0.8), s.get("dur", 0.8)
        i0, i1 = int(a * SR), int(s["at"] * SR)
        f = min(int(0.08 * SR), max(1, (i1 - i0) // 3))
        hole[max(0, i0 - f):i0] = np.minimum(hole[max(0, i0 - f):i0], np.linspace(1, 0, i0 - max(0, i0 - f)))
        hole[i0:i1] = 0.0

    # ── MUSIC ───────────────────────────────────────────────────────────
    music = np.zeros((n, 2), np.float32)
    for c in plan.get("music", []):
        length = c["end"] - c["start"]
        clip = decode(c["file"], SR, 2, ss=c.get("src_offset", 0.0), t=length)
        meas = decode(c["file"], SR, 2, ss=c.get("src_offset", 0.0), t=min(30.0, max(3.5, length)))
        ml = loudness(data=meas)["I"] or -20.0
        # level in gaps = bed_lufs + duck ; under VO the envelope removes `duck`
        lift = plan.get("target_lufs", -14.0) - plan.get("vo_lufs", -16.0)  # master gain expected later
        g = (bed_lufs - lift + duck) - ml + c.get("trim_db", 0.0)
        clip = fade(clip * db(g), c.get("fade_in", 0.3), c.get("fade_out", 2.0))
        place(music, clip, c["start"])
        report["cues"].append({"type": "music", "label": c.get("label"), "file": os.path.basename(c["file"]),
                               "start": c["start"], "end": c["end"], "src_lufs_30s": ml, "gain_db": round(g, 2)})
    if plan.get("music"):
        music = eq_dip(music, plan.get("eq_f", 3000), plan.get("eq_g", -3.5), plan.get("eq_q", 1.0))[:n]
        if len(music) < n:
            music = np.vstack([music, np.zeros((n - len(music), 2), np.float32)])
    music *= (music_gain_env * hole)[:, None]

    # ── AMBIENCE ────────────────────────────────────────────────────────
    amb = np.zeros((n, 2), np.float32)
    for c in plan.get("ambience", []):
        length = c["end"] - c["start"]
        clip = decode(c["file"], SR, 2, ss=c.get("src_offset", 0.0), t=length)
        al = loudness(data=clip)["I"] or -40.0
        g = c.get("lufs", -38.0) - al
        clip = fade(clip * db(g), c.get("fade", 1.5), c.get("fade", 1.5))
        place(amb, clip, c["start"])
        report["cues"].append({"type": "ambience", "file": os.path.basename(c["file"]), "start": c["start"], "gain_db": round(g, 2)})
    if typed:
        amb *= hole_amb[:, None]
    else:
        amb *= hole[:, None]
    # ambience ducks under designated hits (the hit reads, the room doesn't pump)
    for c in plan.get("sfx", []):
        if c.get("duck_amb_db"):
            ease_gap(hole_amb2 := np.ones(n, dtype=np.float32), c["at"] - 0.05, c["at"] + 0.6, db(-abs(c["duck_amb_db"])), exit_s=0.08, ret_s=0.5)
            amb *= hole_amb2[:, None]

    # room-tone floor (continuous, under everything; stays inside designed silences)
    room = np.zeros((n, 2), np.float32)
    if plan.get("room_tone"):
        from scipy.signal import butter, sosfilt
        rng = np.random.default_rng(plan["room_tone"].get("seed", 7))
        L = 37 * SR  # a 37-s loop, tiled (memory: a full-length float64 noise bus OOMs a 3 GB box)
        w = rng.standard_normal((L + SR, 2)).astype(np.float32)
        # pink-ish: −3 dB/oct via a cascade of one-pole lowpasses, then band-limit 60 Hz–2.5 kHz
        sos = butter(2, [60, 2500], btype="band", fs=SR, output="sos")
        b = sosfilt(butter(1, 400, fs=SR, output="sos"), w, axis=0) * 0.6 + w * 0.15
        loop = sosfilt(sos, b, axis=0).astype(np.float32)[SR:]  # drop the filter settle
        loop[:, 1] = 0.7 * loop[:, 1] + 0.3 * loop[:, 0]  # mostly-correlated, like a real room mic pair
        x = int(0.5 * SR)  # 0.5-s equal-power crossfade tail→head so the loop seam is invisible
        r = np.linspace(0, np.pi / 2, x, dtype=np.float32)[:, None]
        loop[:x] = loop[:x] * np.sin(r) + loop[-x:] * np.cos(r)
        loop = loop[:-x]
        rl = loudness(data=loop)["I"] or -40.0
        loop *= db(plan["room_tone"].get("lufs", -44.0) - rl)
        del w, b
        room = np.tile(loop, (n // len(loop) + 1, 1))[:n].copy()
        room = fade(room, 1.5, 1.5)

    # ── SFX ─────────────────────────────────────────────────────────────
    sfx = np.zeros((n, 2), np.float32)
    events = {}
    for c in plan.get("sfx", []):
        key = round(c["at"], 1)
        if key in events:
            print(f"WARNING: more than one SFX at {c['at']}s ({events[key]} + {c['file']}) — spec allows 1 per event")
        events[key] = os.path.basename(c["file"])
        clip = decode(c["file"], SR, 2, ss=c.get("src_offset", 0.0), t=c.get("max_len"))
        pk = float(np.max(np.abs(clip))) or 1.0
        clip = clip / pk * db(c.get("peak_db", -15.0))
        lead = c.get("lead_ms", 15 if c.get("kind") == "whoosh" else 0) / 1000.0
        if c.get("fade_in") or c.get("fade_out"):
            clip = fade(clip, c.get("fade_in", 0.0), c.get("fade_out", 0.0))
        place(sfx, clip, c["at"] - lead)
        report["cues"].append({"type": "sfx", "kind": c.get("kind"), "file": os.path.basename(c["file"]), "at": c["at"], "lead_ms": lead * 1000})

    # ── SUM + MASTER ────────────────────────────────────────────────────
    if typed:
        sfx *= hole_sfx[:, None]
    for name, bus in (("vo", vo), ("music", music), ("sfx", sfx), ("amb", amb), ("room", room)):
        write_wav(os.path.join(out, f"stem_{name}.wav"), bus, SR, 24)
    mix = vo + music + sfx + amb + room
    pre = os.path.join(out, "_premaster.wav")
    write_wav(pre, mix, SR, 32)
    tl, tp = plan.get("target_lufs", -14.0), plan.get("true_peak", -1.5)
    final = os.path.join(out, "mix_master_48k.wav")
    if plan.get("master") == "limiter":
        # one gain stage + a true-peak-safe limiter; second pass corrects the limiter's loudness loss
        ceiling = db(plan.get("limit_dbtp", -2.0) - 0.6)  # alimiter is sample-peak: keep 0.6 dB for inter-sample overs
        g = tl - (loudness(data=mix)["I"] or tl)
        for _ in range(5):
            af = f"volume={g:.2f}dB,alimiter=limit={ceiling:.3f}:attack=5:release=50:level=false:latency=true"
            r2 = run(["-v", "error", "-y", "-i", pre, "-af", af, "-ar", str(SR), "-c:a", "pcm_s24le", final])
            if r2.returncode:
                raise RuntimeError(r2.stderr[-500:])
            got = loudness(final)["I"] or tl
            if abs(got - tl) <= 0.15:
                break
            g += tl - got
        report["master_chain"] = af
    else:
        final = None
    r1 = None if final else run(["-nostats", "-i", pre, "-af", f"loudnorm=I={tl}:TP={tp}:LRA=11:print_format=json", "-f", "null", "-"]).stderr
    if final is None:
        final = os.path.join(out, "mix_master_48k.wav")
        _loudnorm(pre, final, r1, tl, tp)
    os.remove(pre)
    _finish(plan, report, out, final, mix, music, duck_env, T, n, tl)


def _loudnorm(pre, final, r1, tl, tp):
    js = json.loads(r1[r1.rfind("{"): r1.rfind("}") + 1])
    af = (f"loudnorm=I={tl}:TP={tp}:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    r2 = run(["-v", "error", "-y", "-i", pre, "-af", af, "-ar", str(SR), "-c:a", "pcm_s24le", final])
    if r2.returncode:
        raise RuntimeError(r2.stderr[-500:])


def _finish(plan, report, out, final, mix, music, duck_env, T, n, tl):
    fin = loudness(final)
    gain_applied = (fin["I"] or tl) - (loudness(data=mix)["I"] or tl)
    # bed level actually achieved UNDER THE VOICE: music stem, VO-active samples only, 30-s windows
    wins = []
    for k in range(0, max(1, int(T) - 29), 30):
        sl = slice(k * SR, min(n, (k + 30) * SR))
        mask = duck_env[sl] > 0.99
        seg = music[sl][mask]
        if len(seg) > 3 * SR and np.max(np.abs(seg)) > 1e-5:
            wins.append(round((loudness(data=seg)["I"] or -70) + gain_applied, 1))
    report.update({
        "final": fin, "final_gain_db": round(gain_applied, 2),
        "bed_lufs_30s_windows": wins,
        "checks": {
            "integrated_ok": fin["I"] is not None and abs(fin["I"] - tl) <= 0.5,
            "true_peak_ok": fin["TP"] is not None and fin["TP"] <= -1.0,
            "bed_in_range": all(-31.5 <= w <= -23.5 for w in wins) if wins else None,
        },
    })
    json.dump(report, open(os.path.join(out, "mix_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(report["final"]), json.dumps(report["checks"]))


if __name__ == "__main__":
    main()
