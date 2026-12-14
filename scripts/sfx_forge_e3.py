#!/usr/bin/env python3
"""sfx_forge_e3.py — E3 «ماذا تقول الأشرطة؟» additions to the Riwaq SFX pack (original procedural audio).

Reuses the primitives of sfx_forge.py (48 kHz / 24-bit / stereo, deterministic seeds, spot SFX peak −3 dBFS,
ambiences ≈ −30 LUFS + crossfade loop; reel_spin_loop sits lower at ≈ −40). 100 % original, no third-party material.
Editorial rule: device / tape / room sounds only, so never a body, a scream or a voice.

Usage: /tmp/venv/bin/python scripts/sfx_forge_e3.py OUT_DIR [--only a,b] [--list]
"""
import csv
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx_forge import (SR, TAU, rng, t_axis, white, pink, brown, bandpass, lowpass, highpass, exp_decay, fade,  # noqa: E402
                       make_ir, reverb, pan, widen, peak_norm, rms_norm_lufs_approx, loopify, dc_block, write_wav)
from sfx_forge_e2 import modal, amb_finish, place  # noqa: E402

LAB_IR = dict(rt60=0.38, predelay=0.004, bright=6500, dark=1500)  # small cinderblock lab room


# ───────────────────────── foley ─────────────────────────
def switch_click(seed, heavy=True):
    """Bakelite lever switch thrown on a steel panel: lever travel scrape, detent snap, panel ring, contact tick."""
    r = rng(seed)
    dur = 0.7
    n = int(dur * SR)
    y = np.zeros(n)
    trav = int(0.035 * SR)  # lever travel
    y[:trav] += bandpass(pink(trav, r), 1200, 6000) * np.hanning(trav) * 0.10
    m = int(0.5 * SR)
    snap = bandpass(white(m, r), 1800, 11000) * exp_decay(m, 0.0009) * 1.2
    body = modal(m, r, [(320, 0.8 if heavy else 0.4, 0.030), (760, 0.6, 0.020), (1540, 0.35, 0.012), (2950, 0.18, 0.008)], 0.02)
    panel = modal(m, r, [(1180, 0.10, 0.12), (2240, 0.06, 0.09)], 0.01)  # steel panel ring
    thump = lowpass(white(m, r), 260) * exp_decay(m, 0.007) * (1.4 if heavy else 0.6)
    place(y, snap + body + panel + thump, 0.035)
    place(y, bandpass(white(int(0.01 * SR), r), 3000, 9000) * np.hanning(int(0.01 * SR)) * 0.25, 0.035 + 0.012)  # contact tick
    st = reverb(pan(y, r.uniform(-0.08, 0.08)), make_ir(seed + 5, **LAB_IR), wet=0.14)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.15)


def relay_clunk(seed):
    """Relay pull-in clunk + a short 60 Hz electrical buzz of the device (never a body sound)."""
    r = rng(seed)
    dur = 1.1
    n = int(dur * SR)
    t = t_axis(dur)
    y = np.zeros(n)
    m = int(0.4 * SR)
    clunk = lowpass(white(m, r), 900) * exp_decay(m, 0.012) * 1.3 + modal(m, r, [(190, 0.7, 0.04), (520, 0.4, 0.02)])
    place(y, clunk, 0.0)
    env = np.clip((t - 0.02) / 0.01, 0, 1) * np.clip((0.55 - t) / 0.08, 0, 1)
    saw = sum(np.sin(TAU * 60 * k * t + r.uniform(0, TAU)) / k for k in range(1, 24))
    buzz = bandpass(np.sign(saw) * 0.3 + saw * 0.2, 90, 3500) * env * 0.35
    place(y, -0.6 * clunk, 0.55)  # release
    y += buzz
    st = reverb(pan(y, 0), make_ir(seed + 3, **LAB_IR), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.2)


def _transport(n, r, f_start, f_end, t_ramp, dur):
    """Motor + capstan whine + reel rumble with frequency glide f_start → f_end over t_ramp."""
    t = np.arange(n) / SR
    k = np.clip(t / t_ramp, 0, 1)
    k = k * k * (3 - 2 * k)
    f = f_start + (f_end - f_start) * k
    ph = np.cumsum(f) / SR
    motor = (np.sin(TAU * ph) + 0.4 * np.sin(TAU * 2 * ph) + 0.15 * np.sin(TAU * 3 * ph)) * 0.12
    whine = np.sin(TAU * ph * 9.3) * 0.025
    rumble = lowpass(brown(n, r), 160) * 0.5 * (0.4 + 0.6 * np.clip(f / max(f_start, f_end), 0, 1))
    flutter = 1 + 0.03 * np.sin(TAU * 0.9 * t + r.uniform(0, TAU))
    hiss = bandpass(white(n, r), 3000, 12000) * 0.012
    return (motor + whine + rumble) * flutter + hiss


def tape_start(seed):
    """Reel-to-reel start: transport lever clunk, pinch roller engage, motor spin-up to speed."""
    r = rng(seed)
    dur = 2.2
    n = int(dur * SR)
    y = np.zeros(n)
    m = int(0.4 * SR)
    place(y, lowpass(white(m, r), 1100) * exp_decay(m, 0.01) * 1.2 + modal(m, r, [(240, 0.6, 0.03), (690, 0.4, 0.015)]), 0.0)
    place(y, bandpass(white(m, r), 1500, 7000) * exp_decay(m, 0.002) * 0.5, 0.11)  # pinch roller
    run = _transport(n - int(0.1 * SR), r, 8, 50, 0.9, dur)
    env = np.clip(np.arange(len(run)) / (0.2 * SR), 0, 1)
    place(y, run * env * 0.9, 0.1)
    st = reverb(widen(pan(y, 0), 0.2, seed), make_ir(seed + 2, **LAB_IR), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.35)


def tape_stop(seed):
    """Reel-to-reel stop: motor slows down (pitch falls), stop lever clunk at the end."""
    r = rng(seed)
    dur = 1.8
    n = int(dur * SR)
    t = t_axis(dur)
    run = _transport(n, r, 50, 3, 1.2, dur) * np.clip((1.35 - t) / 0.3, 0, 1)
    y = run
    m = int(0.4 * SR)
    place(y, lowpass(white(m, r), 1000) * exp_decay(m, 0.01) * 1.1 + modal(m, r, [(220, 0.6, 0.03), (640, 0.35, 0.015)]), 1.25)
    st = reverb(widen(pan(y, 0), 0.2, seed), make_ir(seed + 4, **LAB_IR), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.002, 0.3)


def splice_cut(seed):
    """Tape splice: razor blade snip through tape in the splicing block + adhesive tape slap/press."""
    r = rng(seed)
    dur = 0.75
    n = int(dur * SR)
    y = np.zeros(n)
    m = int(0.25 * SR)
    snip = bandpass(white(m, r), 3500, 14000) * exp_decay(m, 0.0016) * 1.0 + modal(m, r, [(4200, 0.25, 0.012), (6900, 0.15, 0.008)])
    place(y, bandpass(pink(int(0.03 * SR), r), 2000, 8000) * np.hanning(int(0.03 * SR)) * 0.15, 0.0)  # blade draw
    place(y, snip, 0.03)
    slap = lowpass(white(m, r), 1800) * exp_decay(m, 0.006) * 0.9 + modal(m, r, [(380, 0.4, 0.02), (900, 0.25, 0.01)])
    place(y, slap, 0.24)
    peel = int(0.12 * SR)
    place(y, bandpass(white(peel, r), 1500, 6000) * np.hanning(peel) * np.abs(np.sin(np.linspace(0, 40, peel))) * 0.12, 0.10)
    st = reverb(pan(y, 0.05), make_ir(seed + 6, rt60=0.3, bright=8000), wet=0.1)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.12)


def headphones_on(seed):
    """Over-ear headphones lifted and placed on: pad rub, headband creak, cable rustle (2026 listening)."""
    r = rng(seed)
    dur = 1.4
    n = int(dur * SR)
    y = np.zeros(n)
    rub = int(0.35 * SR)
    place(y, bandpass(pink(rub, r), 300, 3000) * np.hanning(rub) * 0.35, 0.15)
    cr = int(0.12 * SR)
    tm = np.arange(cr) / SR
    creak = np.sign(np.sin(TAU * np.cumsum(220 * (1 + 0.6 * tm / 0.12)) / SR)) * np.hanning(cr) * 0.05
    place(y, bandpass(creak, 600, 4000), 0.32)
    m = int(0.3 * SR)
    place(y, lowpass(white(m, r), 500) * exp_decay(m, 0.02) * 0.8, 0.5)  # pads settle
    cab = int(0.6 * SR)
    place(y, bandpass(white(cab, r), 1500, 7000) * np.hanning(cab) * (np.abs(r.normal(0, 1, cab)) > 2.2) * 0.4, 0.6)
    st = reverb(widen(pan(y, 0), 0.25, seed), make_ir(seed + 1, rt60=0.3, bright=7000), wet=0.08)[:, :n]
    return fade(peak_norm(st, -3), 0.002, 0.2)


def room_drop(seed):
    """Room tone that cuts to silence: lab air + hum, a soft low 'drop' pulse, then nothing (learner falls silent)."""
    r = rng(seed)
    dur = 3.0
    n = int(dur * SR)
    t = t_axis(dur)
    tone = lowpass(pink(n, r), 2500) * 0.06 + np.sin(TAU * 120 * t) * 0.008
    env = np.where(t < 1.0, 1.0, np.exp(-(t - 1.0) / 0.05))
    m = int(1.2 * SR)
    tm = np.arange(m) / SR
    drop = np.sin(TAU * (55 - 15 * tm) * tm) * np.exp(-tm / 0.35) * 0.5
    y = tone * env
    place(y, drop, 0.98)
    st = reverb(pan(y, 0), make_ir(seed + 9, rt60=1.1, bright=3000), wet=0.18)[:, :n]
    return fade(peak_norm(st, -6), 0.3, 0.3)


# ───────────────────────── loops ─────────────────────────
def fluorescent_hum_loop(seed, dur=24.0):
    """1961 lab fluorescent tubes: 120 Hz hum with harmonics, ballast buzz, slow flicker drift, faint room air."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    hum = sum(a * np.sin(TAU * f * t + r.uniform(0, TAU)) for f, a in [(120, 1.0), (240, 0.45), (360, 0.22), (480, 0.12), (600, 0.06)])
    hum *= 1 + 0.05 * np.sin(TAU * 0.13 * t) + 0.03 * lowpass(white(n, r), 3)
    buzz = bandpass(white(n, r), 2000, 6000) * (0.5 + 0.5 * np.sin(TAU * 120 * t)) * 0.03
    air = lowpass(pink(n, r), 1200) * 0.18
    y = np.stack([hum * 0.08 + buzz + air, hum * 0.08 * 0.97 + buzz * 0.9 + np.roll(air, 977)])
    st = reverb(y, make_ir(seed + 2, **LAB_IR), wet=0.15)[:, :n]
    return amb_finish(st, -30.0)


def stopwatch_tick_loop(seed, dur=12.0):
    """Mechanical stopwatch: 5 ticks/s escapement (tick-tock alternation), tiny case ring. Loops seamlessly."""
    r = rng(seed)
    n = int(dur * SR)
    y = np.zeros(n)
    rate = 5.0
    for i in range(int(dur * rate)):
        at = i / rate + r.normal(0, 0.0008)
        m = int(0.05 * SR)
        f = 5200 if i % 2 == 0 else 4600
        tick = bandpass(white(m, r), 2500, 11000) * exp_decay(m, 0.0007) + modal(m, r, [(f, 0.25, 0.006), (f * 1.62, 0.12, 0.004)])
        place(y, tick * (1.0 if i % 2 == 0 else 0.8), max(0.0, at))
    st = reverb(pan(y, 0.1), make_ir(seed + 1, rt60=0.25, bright=9000), wet=0.08)[:, :n]
    st = peak_norm(st, -9)
    return loopify(st, 0.05)


def reel_spin_loop(seed, dur=20.0):
    """Reels turning at speed + soft tape hiss + a slow wow; bed under tape shots (≈ −40 LUFS)."""
    r = rng(seed)
    n = int(dur * SR)
    run = _transport(n, r, 50, 50, 0.01, dur)
    t = t_axis(dur)
    tick = np.zeros(n)
    for i in range(int(dur * 1.6)):  # reel hub tick once per revolution
        m = int(0.02 * SR)
        place(tick, bandpass(white(m, r), 1500, 6000) * exp_decay(m, 0.002) * 0.15, i / 1.6)
    y = (run + tick) * (1 + 0.02 * np.sin(TAU * 0.5 * t))
    st = widen(pan(y, 0), 0.3, seed)
    return amb_finish(st, -40.0)


def courtroom_tone_loop(seed, dur=30.0):
    """Large hall room tone: low air, distant wordless murmur (band-limited babble texture), chair creaks, long reverb."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    air = lowpass(brown(n, r), 300) * 0.5 + lowpass(pink(n, r), 1500) * 0.08
    babble = np.zeros(n)
    for _ in range(14):  # formant-like bandpassed noise with syllabic AM, no intelligible content
        fc = r.uniform(350, 1400)
        am = np.clip(lowpass(white(n, r), r.uniform(3, 6)) * 9, 0, 1)
        babble += bandpass(pink(n, r), fc * 0.7, fc * 1.3) * am * 0.05
    babble = lowpass(babble, 1800)
    y = np.stack([air + babble, np.roll(air, 1501) + np.roll(babble, 2903)])
    for _ in range(int(dur / 6)):
        m = int(0.25 * SR)
        tm = np.arange(m) / SR
        cr = bandpass(np.sign(np.sin(TAU * np.cumsum(r.uniform(150, 300) * (1 + 0.3 * tm)) / SR)), 300, 2500) * np.hanning(m) * 0.03
        at = int(r.uniform(0, dur - 1) * SR)
        y[:, at: at + m] += pan(cr, r.uniform(-0.8, 0.8))
    st = reverb(y, make_ir(seed + 4, rt60=2.2, predelay=0.03, bright=3500, dark=900), wet=0.45)[:, :n]
    return amb_finish(st, -30.0)


PACK_E3 = [
    ("switch_click_01", lambda: switch_click(1301, True), "foley", "heavy lever switch thrown (generator), the one sound of step ④"),
    ("switch_click_02", lambda: switch_click(1302, False), "foley", "lighter switch variant"),
    ("relay_clunk_01", lambda: relay_clunk(1311), "foley", "relay clunk + short electrical buzz of the device"),
    ("tape_start_01", lambda: tape_start(1321), "foley", "reel-to-reel start: transport clunk + motor spin-up"),
    ("tape_stop_01", lambda: tape_stop(1322), "foley", "reel-to-reel stop / slow-down"),
    ("reel_spin_loop", lambda: reel_spin_loop(1331), "ambience", "reels turning + soft hiss (bed under tape shots, −40 LUFS)"),
    ("splice_cut_01", lambda: splice_cut(1341), "transition", "tape splice: blade snip + tape slap (signature TapeSplice)"),
    ("room_drop_01", lambda: room_drop(1351), "tension", "room tone cuts to silence (learner falls silent / reveals)"),
    ("fluorescent_hum_loop", lambda: fluorescent_hum_loop(1361), "ambience", "1961 lab fluorescent hum"),
    ("stopwatch_tick_loop", lambda: stopwatch_tick_loop(1371), "foley", "mechanical stopwatch ticking"),
    ("courtroom_tone_loop", lambda: courtroom_tone_loop(1381), "ambience", "large hall room tone + distant murmur (wordless)"),
    ("headphones_on_01", lambda: headphones_on(1391), "foley", "headphones placed on / cable rustle (2026 listening)"),
]


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    if "--list" in sys.argv:
        for name, _, cat, use in PACK_E3:
            print(f"{name:24s} {cat:10s} {use}")
        return
    out = sys.argv[1]
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    os.makedirs(out, exist_ok=True)
    rows = []
    for name, fn, cat, use in PACK_E3:
        if only and name not in only:
            continue
        x = fn()
        if x.ndim == 1:
            x = np.stack([x, x])
        x = dc_block(x, loop=name.endswith("_loop"))
        write_wav(os.path.join(out, name + ".wav"), x)
        peak = 20 * np.log10(np.max(np.abs(x)) + 1e-12)
        rows.append({"file": name + ".wav", "category": cat, "duration_s": round(x.shape[1] / SR, 3), "peak_dbfs": round(peak, 1),
                     "use": use, "format": "48kHz/24-bit/stereo", "license": "Original procedural work (Riwaq) — no third-party material",
                     "generator": f"scripts/sfx_forge_e3.py::{name}"})
        print(f"✔ {name:24s} {rows[-1]['duration_s']:6.2f}s  peak {peak:5.1f} dBFS", flush=True)
    with open(os.path.join(out, "sfx_pack_E3_forged.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
