#!/usr/bin/env python3
"""sfx_forge_e2.py — E2 «محاكمة القهوة» additions to the Riwaq SFX pack (original procedural audio).

Reuses the primitives of sfx_forge.py (same 48 kHz / 24-bit / stereo format, deterministic seeds,
spot SFX peak −3 dBFS, ambiences ≈ −30 LUFS + crossfade loop). 100 % original, no third-party material.

Signature: cup_set_wood_01/02 — a small clay cup set down on a wooden table (the episode's sonic motif:
the viewer's cup / the 1511 cup). Physical model: wood plate modes + ceramic inharmonic partials.

Usage: /tmp/venv/bin/python scripts/sfx_forge_e2.py OUT_DIR [--only a,b] [--list]
"""
import csv
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx_forge import (SR, TAU, rng, t_axis, white, pink, brown, bandpass, lowpass, highpass, exp_decay, fade,  # noqa: E402
                       make_ir, reverb, pan, widen, peak_norm, rms_norm_lufs_approx, loopify, dc_block, write_wav,
                       crackle_events, stft_shape, band_gain, impact)


def modal(n, r, modes, jitter=0.01):
    """Sum of decaying sinusoids. modes = [(freq, amp, tau_s)]."""
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f, a, tau in modes:
        f = f * (1 + r.normal(0, jitter))
        y += a * np.sin(TAU * f * t + r.uniform(0, TAU)) * np.exp(-t / tau)
    return y


def amb_finish(st, target=-30.0, ceiling_db=-3.0):
    """Ambience loudness match + soft peak limiter (crackle/shout spikes) + seamless loop."""
    st = rms_norm_lufs_approx(st, target)
    c = 10 ** (ceiling_db / 20)
    for _ in range(2):  # limiting lowers loudness a little → re-match once
        st = np.where(np.abs(st) > 0.5 * c, np.sign(st) * (0.5 * c + 0.5 * c * np.tanh((np.abs(st) - 0.5 * c) / (0.5 * c))), st)
        st = rms_norm_lufs_approx(st, target)
    st = np.clip(st, -c, c)
    return loopify(st, 2.0)


def place(buf, x, at):
    i = int(at * SR)
    j = min(len(buf), i + len(x))
    if j > i:
        buf[i:j] += x[: j - i]
    return buf


# ───────────────────────── recipes ─────────────────────────
def cup_set_wood(seed, double=True):
    """Clay cup set on a wooden table: soft pre-contact scrape, wood knock + ceramic ring, tiny rattle."""
    r = rng(seed)
    dur = 1.2
    n = int(dur * SR)
    y = np.zeros(n)
    # 1) base touches the wood a hair early (rim tilt) → tiny tick, then the full set
    hits = [(0.000, 0.35), (0.018 + r.uniform(0, 0.01), 1.0)] if double else [(0.0, 1.0)]
    if double:  # settle wobble
        hits.append((0.075 + r.uniform(0, 0.02), 0.22))
    for at, g in hits:
        m = int(0.6 * SR)
        wood = modal(m, r, [(170, 0.9, 0.035), (410, 0.7, 0.025), (880, 0.45, 0.016), (1650, 0.25, 0.010)], 0.03)
        clay = modal(m, r, [(2350, 0.30, 0.09), (3780, 0.22, 0.07), (5400, 0.14, 0.05), (7900, 0.06, 0.03)], 0.02)
        click = bandpass(white(m, r), 1500, 9000) * exp_decay(m, 0.0012) * 0.8
        thump = lowpass(white(m, r), 300) * exp_decay(m, 0.006) * 1.6
        place(y, g * (wood + clay * (0.7 + 0.3 * g) + click + thump), at)
    # 2) faint pre-contact air/scrape (hand movement)
    m = int(0.12 * SR)
    scr = bandpass(pink(m, r), 900, 4000) * np.hanning(m) * 0.05
    y = place(np.concatenate([np.zeros(int(0.12 * SR)), y])[: n + int(0.12 * SR)], scr, 0.0)
    st = reverb(pan(y, r.uniform(-0.1, 0.1)), make_ir(seed + 7, rt60=0.45, predelay=0.006, bright=7000, dark=1800), wet=0.16)
    return fade(peak_norm(st[:, : len(y)], -3), 0.0005, 0.12)


def coffee_pour(seed, dur=2.4):
    """Thin stream from a dallah spout into a small cup: stream hiss + Minnaert bubbles, resonance rising as it fills."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    env = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.25, 0, 1)
    stream = bandpass(pink(n, r), 600, 5000) * 0.10
    fill = t / dur  # cup fills → resonance rises
    stream = stft_shape(stream, lambda ts, f: 0.3 + 1.6 * band_gain(900 + 1700 * min(ts / dur, 1), f, 0.5))[:n]
    bub = np.zeros(n)
    k = 0
    tt = 0.05
    while tt < dur - 0.2:
        tt += r.exponential(1 / 110)
        f0 = r.uniform(700, 1800) * (1 + 0.8 * fill[min(int(tt * SR), n - 1)])
        m = int(0.03 * SR)
        tb = np.arange(m) / SR
        tau = r.uniform(0.004, 0.012)
        b = np.sin(TAU * f0 * tb * (1 + 6 * tb)) * np.exp(-tb / tau) * r.lognormal(0, 0.5) * 0.45
        place(bub, b, tt)
        k += 1
    y = (stream + bub) * env
    st = reverb(widen(pan(y, 0.05), 0.15, seed), make_ir(seed + 3, rt60=0.4, bright=8000), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.01, 0.2)


def lamp_snuff(seed):
    """Oil-lamp wick pinched out: soft 'pff', flame flutter dying, faint sizzle."""
    r = rng(seed)
    dur = 0.9
    n = int(dur * SR)
    t = t_axis(dur)
    puff = lowpass(white(n, r), 1400) * np.exp(-((t - 0.06) / 0.035) ** 2) * 0.9
    flutter = bandpass(brown(n, r), 80, 400) * (1 + np.sin(TAU * 13 * t)) * np.exp(-t / 0.12) * 0.6
    sizzle = crackle_events(n, r, lambda s: 120 * np.exp(-s / 0.15), band=(3000, 11000), dur_ms=(0.2, 1.2)) * 0.25
    y = puff + flutter + sizzle
    st = reverb(pan(y, 0), make_ir(seed + 1, rt60=0.35, bright=6000), wet=0.1)[:, :n]
    return fade(peak_norm(st, -3), 0.002, 0.3)


def pottery_smash(seed):
    """Clay pot dropped on stone: thud + crack + scattering shards (density decays) + grit."""
    r = rng(seed)
    dur = 2.2
    n = int(dur * SR)
    y = np.zeros(n)
    m = int(0.8 * SR)
    thud = lowpass(white(m, r), 220) * exp_decay(m, 0.03) * 2.0 + modal(m, r, [(95, 1.0, 0.06), (210, 0.6, 0.04)])
    crack = bandpass(white(m, r), 800, 7000) * exp_decay(m, 0.012) * 1.4
    place(y, thud + crack, 0.0)
    tt = 0.01
    while tt < 1.6:
        tt += r.exponential(0.012 + 0.08 * tt)
        k = int(0.35 * SR)
        g = np.exp(-tt / 0.45) * r.lognormal(0, 0.6)
        f = r.uniform(1800, 6500)
        shard = modal(k, r, [(f, 0.5, r.uniform(0.02, 0.07)), (f * r.uniform(1.4, 1.9), 0.3, 0.03), (f * 2.7, 0.15, 0.015)], 0.02)
        shard += bandpass(white(k, r), 2000, 10000) * exp_decay(k, 0.002) * 0.5
        place(y, shard * g * 0.6, tt)
    grit = crackle_events(n, r, lambda s: 300 * np.exp(-s / 0.4), band=(2500, 10000)) * 0.3
    y += grit
    st = reverb(widen(pan(y, 0), 0.35, seed), make_ir(seed + 2, rt60=0.9, bright=5000), wet=0.2)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.4)


def coins_clink(seed):
    """A few silver coins dropped on a wooden counter, one rolls and settles."""
    r = rng(seed)
    dur = 1.8
    n = int(dur * SR)
    y = np.zeros(n)
    times = np.sort(np.concatenate([[0.0], r.uniform(0.02, 0.35, 5)]))
    for i, at in enumerate(times):
        m = int(1.0 * SR)
        f = r.uniform(2600, 4200)
        coin = modal(m, r, [(f, 0.6, 0.35), (f * 1.53, 0.45, 0.25), (f * 2.12, 0.3, 0.18), (f * 2.9, 0.18, 0.1)], 0.005)
        coin += bandpass(white(m, r), 3000, 12000) * exp_decay(m, 0.001)
        wood = modal(m, r, [(380, 0.4, 0.02), (900, 0.3, 0.012)])
        place(y, (coin * 0.5 + wood) * (1.0 if i == 0 else r.uniform(0.3, 0.7)), at)
    # wobble-settle of the last coin (accelerating taps)
    at, gap = 0.55, 0.09
    while gap > 0.006 and at < 1.4:
        m = int(0.2 * SR)
        place(y, modal(m, r, [(3100, 0.25, 0.05), (4700, 0.15, 0.03)]) * (gap / 0.09) ** 0.5, at)
        at += gap
        gap *= 0.8
    st = reverb(pan(y, 0.1), make_ir(seed + 4, rt60=0.5, bright=9000), wet=0.14)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.3)


def seal_press(seed):
    """Wax seal pressed on a folded letter: soft wax squish + brass matrix thud + paper crinkle."""
    r = rng(seed)
    dur = 1.0
    n = int(dur * SR)
    t = t_axis(dur)
    thud = lowpass(white(n, r), 260) * np.exp(-((t - 0.04) / 0.02) ** 2) * 1.2 + modal(n, r, [(120, 0.6, 0.05), (260, 0.4, 0.03)]) * (t > 0.035)
    squish = bandpass(pink(n, r), 300, 2200) * np.exp(-((t - 0.08) / 0.06) ** 2) * 0.35
    crink = crackle_events(n, r, lambda s: 400 * np.exp(-((s - 0.12) / 0.08) ** 2), band=(1500, 8000)) * 0.4
    y = thud + squish + crink
    st = reverb(pan(y, 0), make_ir(seed + 5, rt60=0.4, bright=6000), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.001, 0.3)


def _voice(n, r, f0_curve, formants, breath=0.15):
    """Glottal-pulse source (band-limited saw) through formant bandpasses — wordless, never intelligible."""
    phase = np.cumsum(f0_curve) / SR
    src = np.zeros(n)
    for h in range(1, 28):
        src += np.sin(TAU * h * phase) / h * (h * np.mean(f0_curve) < 6000)
    src += white(n, r) * breath
    out = np.zeros(n)
    for fc, bw, g in formants:
        out += bandpass(src, fc - bw / 2, fc + bw / 2, order=3.0) * g
    return out


def crier_distant(seed):
    """Town crier calling far down the street: long wordless vowel call, heavy distance (LPF + hall)."""
    r = rng(seed)
    dur = 4.2
    n = int(dur * SR)
    t = t_axis(dur)
    f0 = 175 + 45 * np.exp(-((t - 0.9) / 0.5) ** 2) + 30 * np.exp(-((t - 2.2) / 0.35) ** 2) - 25 * np.clip(t - 2.8, 0, 1)
    f0 *= 1 + 0.012 * np.sin(TAU * 5.3 * t)
    env = np.clip(t / 0.12, 0, 1) * np.clip((3.3 - t) / 0.5, 0, 1)
    env *= 1 - 0.65 * np.exp(-((t - 1.55) / 0.08) ** 2)  # breath break between two phrases
    y = _voice(n, r, f0, [(750, 160, 1.0), (1150, 180, 0.6), (2500, 260, 0.25)]) * env
    y = lowpass(y, 2200)
    st = reverb(pan(y, -0.35), make_ir(seed + 6, rt60=2.2, predelay=0.05, bright=2800, dark=700), wet=0.55)[:, :n]
    return fade(peak_norm(st, -3), 0.01, 0.6)


def crowd_loop(seed, dur=30.0, agitated=False):
    """Wordless crowd: many formant-babble voices (syllable-rate modulated), never intelligible."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    voices = 26 if agitated else 18
    y = np.zeros((2, n))
    vowels = [(700, 1200), (400, 2000), (550, 900), (300, 2300), (650, 1700)]
    for v in range(voices):
        # speech prosody: smoothed random pitch contour at syllable/phrase rate (±12–18 %), so harmonics glide, never sustain
        pros = lowpass(white(n, r), r.uniform(2.5, 4.5), order=4.0)
        pros = pros / (np.std(pros) + 1e-9)
        f0 = r.uniform(95, 210) * (1 + (0.18 if agitated else 0.12) * pros) * (1 + 0.06 * np.sin(TAU * r.uniform(0.1, 0.4) * t + r.uniform(0, TAU)))
        syl = r.uniform(5.5, 7.5) if agitated else r.uniform(3.5, 5.5)
        gate = np.clip(np.sin(TAU * syl * t + r.uniform(0, TAU)) + 0.3, 0, None) ** 0.7
        talk = (np.sin(TAU * r.uniform(0.05, 0.15) * t + r.uniform(0, TAU)) > (-0.3 if agitated else 0.1)).astype(float)
        talk = np.convolve(talk, np.ones(2400) / 2400, mode="same")
        a, b = vowels[r.integers(len(vowels))]
        voice = _voice(n, r, f0, [(a * r.uniform(0.9, 1.1), 260, 1.0), (b * r.uniform(0.9, 1.1), 360, 0.5)], breath=0.6) * gate * talk
        voice = lowpass(voice, 3000 if agitated else 2400)
        y += pan(voice * r.uniform(0.4, 1.0), r.uniform(-0.9, 0.9))
    if agitated:  # occasional distant shouts + feet
        for _ in range(int(dur * 0.6)):
            at = r.uniform(0, dur - 1.5)
            m = int(1.2 * SR)
            tt = np.arange(m) / SR
            f = r.uniform(230, 340) * (1 + 0.25 * np.exp(-((tt - 0.3) / 0.2) ** 2))
            sh = _voice(m, r, f, [(800, 200, 1.0), (1300, 250, 0.7), (2600, 300, 0.3)]) * np.hanning(m) * r.uniform(1.0, 2.0)
            y[:, int(at * SR): int(at * SR) + m] += pan(lowpass(sh, 2600), r.uniform(-0.8, 0.8))
        feet = crackle_events(n, r, lambda s: 60, band=(200, 1800), dur_ms=(2, 8)) * 0.6
        y += np.stack([feet, np.roll(feet, 900)])
    y += np.stack([lowpass(pink(n, r), 500), lowpass(pink(n, r), 500)]) * 0.15  # room tone
    st = reverb(y, make_ir(seed + 9, rt60=1.3, bright=4000, dark=900), wet=0.35)[:, :n] * 0.5 + y * 0.5
    return amb_finish(st)


def fire_loop(seed, dur=30.0):
    """Burning sacks/timber: low roar + flame flutter + crackle pops + occasional snaps."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    roar = lowpass(brown(n, r), 600) * (1 + 0.3 * lowpass(white(n, r), 3) * 40)
    flutter = bandpass(pink(n, r), 300, 1800) * (0.5 + 0.5 * np.abs(lowpass(white(n, r), 12) * 30)) * 0.4
    crack = crackle_events(n, r, lambda s: 25 + 15 * np.sin(TAU * 0.07 * s) ** 2, band=(1200, 9000), dur_ms=(0.3, 2.5), amp_sigma=1.1)
    snaps = np.zeros(n)
    for _ in range(int(dur * 0.5)):
        m = int(0.15 * SR)
        place(snaps, bandpass(white(m, r), 900, 6000) * exp_decay(m, 0.01) * r.uniform(0.5, 1.5), r.uniform(0, dur - 0.2))
    y = roar * 0.6 + flutter + crack * 0.7 + snaps * 0.5
    st = widen(pan(y, 0), 0.5, seed)
    return amb_finish(st)


def harbour_loop(seed, dur=32.0):
    """16th-c. harbour: water lapping on the quay, hull/rope creaks, sparse distant gulls."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    lap_env = np.zeros(n)
    tt = 0.0
    while tt < dur:
        tt += r.uniform(1.4, 3.2)
        lap_env += np.exp(-((t - tt) / 0.35) ** 2) * r.uniform(0.5, 1.0)
    water = bandpass(pink(n, r), 150, 2500) * (0.25 + lap_env) * 0.5
    slosh = crackle_events(n, r, lambda s: 40 * (0.3 + np.interp(s, t[::480], lap_env[::480])), band=(500, 3500), dur_ms=(3, 15)) * 0.4
    y = np.stack([water + slosh, np.roll(water, 1300) + slosh * 0.8])
    for _ in range(int(dur / 6)):  # creaks
        m = int(0.7 * SR)
        tm = np.arange(m) / SR
        f = r.uniform(140, 260) * (1 + 0.15 * tm)
        cr = np.sign(np.sin(TAU * np.cumsum(f) / SR)) * np.hanning(m) * 0.06
        at = int(r.uniform(0, dur - 1) * SR)
        y[:, at: at + m] += pan(bandpass(cr, 300, 2500), r.uniform(-0.6, 0.6))
    for _ in range(int(dur / 5)):  # gulls: two-part descending FM call, distant
        at = r.uniform(0, dur - 1.5)
        calls = r.integers(1, 4)
        for c in range(calls):
            m = int(0.38 * SR)
            tm = np.arange(m) / SR
            f = r.uniform(1300, 1800) * (1.25 - 0.45 * tm / 0.38) * (1 + 0.04 * np.sin(TAU * 32 * tm))
            ph = np.cumsum(f) / SR
            call = (np.sin(TAU * ph) + 0.5 * np.sin(TAU * 2 * ph) + 0.25 * np.sin(TAU * 3 * ph)) * np.sin(np.pi * tm / 0.38) ** 2
            call = lowpass(call, 3500) * r.uniform(0.04, 0.09)
            s = int((at + c * 0.45) * SR)
            y[:, s: s + m] += pan(call, r.uniform(-0.9, 0.9))
    st = reverb(y, make_ir(seed + 8, rt60=1.6, bright=4500), wet=0.2)[:, :n] * 0.4 + y * 0.6
    return amb_finish(st)


PACK_E2 = [
    ("cup_set_wood_01", lambda: cup_set_wood(1201, True), "foley", "SIGNATURE: cup set on wood (title, reveals, viewer's cup)"),
    ("cup_set_wood_02", lambda: cup_set_wood(1202, False), "foley", "SIGNATURE variant: single clean set (ring stain lands)"),
    ("coffee_pour_01", lambda: coffee_pour(1211), "foley", "dallah pour into a small cup"),
    ("lamp_snuff_01", lambda: lamp_snuff(1221), "foley", "oil-lamp wick pinched out"),
    ("pottery_smash_01", lambda: pottery_smash(1231), "foley", "pots smashed (Cairo riot)"),
    ("coins_clink_01", lambda: coins_clink(1241), "foley", "coins on counter (taxed coffeehouses)"),
    ("seal_press_01", lambda: seal_press(1251), "foley", "wax seal pressed on mahdar / letter"),
    ("crier_distant_01", lambda: crier_distant(1261), "voice_fx", "wordless distant crier (ban announced)"),
    ("crowd_murmur_loop", lambda: crowd_loop(1271), "ambience", "coffeehouse / market murmur (wordless)"),
    ("crowd_unrest_loop", lambda: crowd_loop(1272, agitated=True), "ambience", "riot / unrest (wordless)"),
    ("fire_crackle_loop", lambda: fire_loop(1281), "ambience", "burning sacks / Istanbul fire 1633"),
    ("harbour_gulls_loop", lambda: harbour_loop(1291), "ambience", "Mocha / Tahtakale harbour"),
]


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    if "--list" in sys.argv:
        for name, _, cat, use in PACK_E2:
            print(f"{name:24s} {cat:9s} {use}")
        return
    out = sys.argv[1]
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    os.makedirs(out, exist_ok=True)
    rows = []
    for name, fn, cat, use in PACK_E2:
        if only and name not in only:
            continue
        x = fn()
        if x.ndim == 1:
            x = np.stack([x, x])
        x = dc_block(x, loop=cat == "ambience")
        write_wav(os.path.join(out, name + ".wav"), x)
        peak = 20 * np.log10(np.max(np.abs(x)) + 1e-12)
        rows.append({"file": name + ".wav", "category": cat, "duration_s": round(x.shape[1] / SR, 3), "peak_dbfs": round(peak, 1),
                     "use": use, "format": "48kHz/24-bit/stereo", "license": "Original procedural work (Riwaq) — no third-party material",
                     "generator": f"scripts/sfx_forge_e2.py::{name}"})
        print(f"✔ {name:24s} {rows[-1]['duration_s']:6.2f}s  peak {peak:5.1f} dBFS", flush=True)
    with open(os.path.join(out, "sfx_pack_E2_forged.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
