#!/usr/bin/env python3
"""score_forge.py: original procedural documentary score (Riwaq). 100 % original, no samples.

Renders a scene-by-scene underscore from a JSON plan. Every segment shares one key
(D minor) and one leitmotif, so the score reads as ONE composition that changes mood
per scene instead of a playlist.

Instruments (synthesised): string pad (detuned saw stack, low-passed, slow attack),
felt piano (inharmonic additive partials + hammer), pizzicato pluck, staccato low-string
ostinato, timpani, brushed snare (kept below 2 kHz), clock tick (5–8 kHz, clear of the
voice band), sub drone, high shimmer, brass swell (dark→bright filter morph).
Space: synthetic stereo convolution hall (2.6 s). Each segment is loudness-normalised
to −18 LUFS; mix_doc.py then sets the bed under the voice (−24…−31) and ducks it.

Plan schema:
{"sr": 48000, "out_dir": "...", "segments": [
   {"id": "s01", "start": 0.0, "end": 42.5, "mood": "hook_mystery", "bpm": 76, "intensity": 0.5,
    "tail": 1.5, "accents": [7.2, 24.7]}   # accents: absolute times for timpani/sting hits
]}
Moods: hook_mystery, build_to_title, curious_pluck, wonder, dawn, investigation, night,
signal_pulse, analyst_build, military, riser, memorial, climax_build, climax, suspense,
payoff, reflective, outro_theme.

Usage: /tmp/venv/bin/python scripts/score_forge.py plan.json
"""
import json
import os
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
RNG = np.random.default_rng(23)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR * 0.45), "low", fs=SR, output="sos"), x, axis=0)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x, axis=0)


def bp(x, f1, f2, order=2):
    return sosfilt(butter(order, [f1, f2], "band", fs=SR, output="sos"), x, axis=0)


def env(n, a, d, s, r, sus_len=None):
    """ADSR in seconds → array of n samples."""
    e = np.zeros(n)
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = max(1, min(A, n))
    e[:A] = np.linspace(0, 1, A)
    i = A
    if i < n:
        Dn = max(1, min(D, n - i))
        e[i:i + Dn] = np.linspace(1, s, Dn)
        i += Dn
    rel_start = n - R if sus_len is None else min(n, int(sus_len * SR))
    if i < rel_start:
        e[i:rel_start] = s
    if rel_start < n:
        e[rel_start:] = np.linspace(e[max(0, rel_start - 1)], 0, n - rel_start)
    return e


def saw(f, n, phase=0.0):
    t = np.arange(n) / SR
    return 2 * ((f * t + phase) % 1.0) - 1


class Bus:
    def __init__(self, dur):
        self.n = int(dur * SR) + 1
        self.x = np.zeros((self.n, 2))

    def add(self, sig, t, pan=0.0, gain=1.0):
        i = int(t * SR)
        if i >= self.n or i + len(sig) <= 0:
            return
        if sig.ndim == 1:
            l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            sig = np.stack([sig * l, sig * r], 1) * 1.41
        j = min(self.n, i + len(sig))
        self.x[i:j] += sig[: j - i] * gain


# ───────────────────────── instruments ─────────────────────────
def pad(chord, dur, bright=1600, attack=1.6, release=2.0, voices=5, gain=0.12):
    n = int((dur + release) * SR)
    out = np.zeros((n, 2))
    for m in chord:
        f = hz(m)
        for v in range(voices):
            det = (v - (voices - 1) / 2) * 0.0045
            s = saw(f * (1 + det), n, RNG.random())
            pan = (v / (voices - 1) - 0.5) * 1.4 if voices > 1 else 0
            out[:, 0] += s * np.cos((pan + 1) * np.pi / 4)
            out[:, 1] += s * np.sin((pan + 1) * np.pi / 4)
    out = lp(out, bright, 2)
    t = np.arange(n) / SR
    trem = 1 + 0.06 * np.sin(2 * np.pi * 0.17 * t)
    e = env(n, attack, 0.5, 0.9, release, sus_len=dur) * trem
    return out * e[:, None] * gain / max(1, len(chord) * voices) * 6


def piano(m, vel=0.7, dur=3.5):
    f = hz(m)
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    B = 0.00035
    for k in range(1, 11):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 9000:
            break
        tau = (2.8 / (1 + 0.55 * k)) * (1.4 if f < 300 else 1.0)
        s += np.sin(2 * np.pi * fk * t + RNG.random() * 6) * (1 / k ** 1.25) * np.exp(-t / tau)
    s *= np.minimum(1, t / 0.004)
    ham = lp(RNG.standard_normal(int(0.012 * SR)) * np.exp(-np.arange(int(0.012 * SR)) / (0.003 * SR)), 2500)
    s[: len(ham)] += ham * 0.25
    s *= np.where(t > dur - 0.35, np.linspace(1, 0, n) ** 0.2, 1)
    return lp(s, 1500 + 3500 * vel) * vel * 0.32


def pluck(m, vel=0.6):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = hz(m)
    s = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t / (0.32 / k ** 0.5)) for k in range(1, 7))
    s *= np.minimum(1, t / 0.002)
    return lp(s, 2600) * vel * 0.28


def stacc(m, vel=0.6, length=0.22, bright=900):
    n = int((length + 0.12) * SR)
    f = hz(m)
    s = (saw(f, n) + saw(f * 1.004, n, 0.3) + 0.5 * saw(f / 2, n)) / 2.5
    e = env(n, 0.012, length * 0.6, 0.35, 0.12, sus_len=length)
    return lp(s * e, bright, 2) * vel * 0.30


def timpani(m=38, vel=0.8):
    n = int(2.4 * SR)
    t = np.arange(n) / SR
    f = hz(m) * (1 + 0.06 * np.exp(-t / 0.05))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.9) + 0.45 * np.sin(1.504 * ph) * np.exp(-t / 0.5) + 0.25 * np.sin(1.98 * ph) * np.exp(-t / 0.35)
    nz = lp(RNG.standard_normal(n), 420) * np.exp(-t / 0.04) * 0.8
    return (s + nz) * vel * 0.42


def snare(vel=0.5):
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    nz = bp(RNG.standard_normal(n), 250, 1800) * np.exp(-t / 0.07)
    body = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05) * 0.5
    return (nz + body) * vel * 0.30


def tick(high=True, vel=0.5):
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    nz = bp(RNG.standard_normal(n), 5200, 8500) if high else bp(RNG.standard_normal(n), 900, 1700)
    return nz * np.exp(-t / 0.005) * vel * (0.5 if high else 0.6)


def drone(m, dur, gain=0.18):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.003 * t) + 0.25 * np.sin(2 * np.pi * f * 3 * t)
    s *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.07 * t)
    e = env(n, min(3, dur / 3), 0.1, 1, min(3, dur / 3))
    return s * e * gain * 0.35  # sub drone sits UNDER the music, not on top of it (phone check)


def shimmer(dur, notes=(86, 93), gain=0.03):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros((n, 2))
    for i, m in enumerate(notes):
        tr = 0.5 + 0.5 * np.sin(2 * np.pi * (0.11 + 0.05 * i) * t + i)
        s[:, i % 2] += np.sin(2 * np.pi * hz(m) * t) * tr
    return s * env(n, min(4, dur / 3), 0.1, 1, min(4, dur / 3))[:, None] * gain


def brass(chord, dur, gain=0.16):
    n = int(dur * SR)
    s = np.zeros(n)
    for m in chord:
        s += saw(hz(m), n) + saw(hz(m) * 1.003, n, 0.5)
    dark, bright = lp(s, 380, 2), lp(s, 1500, 2)
    w = np.linspace(0, 1, n) ** 1.6
    e = env(n, dur * 0.7, 0.1, 1, dur * 0.25)
    return (dark * (1 - w) + bright * w) * e * gain / len(chord)


def noise_swell(dur, gain=0.05):
    n = int(dur * SR)
    w = np.linspace(0, 1, n) ** 2
    s = bp(RNG.standard_normal(n), 300, 1800) * (1 - w) + bp(RNG.standard_normal(n), 900, 1900) * w
    return s * w * gain


def hall_ir(sec=2.6):
    n = int(sec * SR)
    t = np.arange(n) / SR
    ir = RNG.standard_normal((n, 2)) * np.exp(-t / (sec / 6.9))[:, None]
    ir = lp(ir, 5200)
    ir[: int(0.02 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(0))


IR = None


def reverb(x, wet=0.28):
    global IR
    if IR is None:
        IR = hall_ir()
    y = np.stack([fftconvolve(x[:, c], IR[:, c])[: len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet * 2.2


# ───────────────────────── harmony + motif ─────────────────────────
D = 62  # D4
PROG_MINOR = [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64]]  # Dm Bb F C
PROG_DARK = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]   # Dm Bb Gm A
PROG_WARM = [[53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [46, 53, 58, 65]]   # F C Dm Bb
MOTIF = [(74, 1.0), (77, 1.0), (76, 1.5), (69, 2.5)]            # D5 F5 E5 A4: the leitmotif
MOTIF_WARM = [(77, 1.0), (81, 1.0), (79, 1.5), (72, 2.5)]       # F5 A5 G5 C5


def chords_over(bus, dur, prog, bar_s, bright, gain, attack=1.6, start=0.0):
    t, i = start, 0
    while t < dur:
        d = min(bar_s, dur - t)
        bus.add(pad(prog[i % len(prog)], d, bright=bright, attack=attack, gain=gain), t)
        t += bar_s
        i += 1


def motif_at(bus, t0, beat, warm=False, vel=0.55, octave=0):
    t = t0
    for m, b in (MOTIF_WARM if warm else MOTIF):
        bus.add(piano(m + octave, vel, dur=max(2.5, b * beat + 1.5)), t, pan=0.15)
        t += b * beat


def ostinato(bus, a, b, beat, notes, vel=0.5, bright=900, div=2, accent_every=4, ramp=None):
    step = beat / div
    t, k = a, 0
    while t < b:
        v = vel * (1.25 if k % accent_every == 0 else 1.0)
        if ramp:
            v *= ramp[0] + (ramp[1] - ramp[0]) * (t - a) / max(1e-6, b - a)
        bus.add(stacc(notes[k % len(notes)], v, length=step * 0.7, bright=bright), t, pan=-0.2 + 0.4 * (k % 2))
        t += step
        k += 1


def ticks(bus, a, b, beat, vel=0.35):
    t, k = a, 0
    while t < b:
        bus.add(tick(k % 2 == 0, vel), t, pan=0.5)
        t += beat
        k += 1


# ───────────────────────── moods ─────────────────────────
def render(seg):
    dur = seg["end"] - seg["start"] + seg.get("tail", 1.5)
    bpm = seg.get("bpm", 80)
    beat = 60.0 / bpm
    bar = beat * 4
    I = seg.get("intensity", 0.5)
    mood = seg["mood"]
    bus = Bus(dur)
    acc = [a - seg["start"] for a in seg.get("accents", []) if seg["start"] <= a < seg["end"]]
    # optional "soft": {"from": abs_s, "to": abs_s, "pulse": 0.35, "ramp": 2.0} — scales the RHYTHMIC voices only
    # (velocities; same notes, so the RNG stream and every later segment stay identical). Used by signal_pulse/suspense.
    sw = seg.get("soft")

    def soft(t):
        if not sw:
            return 1.0
        T, r, k = seg["start"] + t, sw.get("ramp", 2.0), sw.get("pulse", 0.35)
        w = min(1.0, max(0.0, (T - sw["from"] + r) / r)) * min(1.0, max(0.0, (sw["to"] + r - T) / r))
        return 1.0 - (1.0 - k) * w

    if mood == "hook_mystery":
        bus.add(drone(38, dur, 0.16), 0)
        ticks(bus, 0.0, dur - 1, beat, 0.32)
        chords_over(bus, dur, PROG_MINOR, bar * 2, 1400, 0.12, attack=3.0)
        for k, t in enumerate(np.arange(5.5, dur - 6, bar * 4)):
            motif_at(bus, t, beat, vel=0.5, octave=-12 if k % 2 else 0)
    elif mood == "build_to_title":
        bus.add(drone(38, dur, 0.18), 0)
        chords_over(bus, dur, PROG_DARK, bar, 1200, 0.12)
        ostinato(bus, 0, dur - 2, beat, [50, 50, 62, 50, 57, 50, 62, 53], vel=0.45, ramp=(0.6, 1.3))
        ticks(bus, 0, dur - 13, beat, 0.3)
        title = acc[-1] if acc else dur - 12
        bus.add(brass([50, 57, 62], min(6, title), 0.2), max(0, title - 6))
        bus.add(timpani(38, 0.9), title)
        motif_at(bus, title + 0.2, beat * 1.15, vel=0.7)
        bus.add(pad([50, 57, 62, 69], dur - title, bright=1800, attack=0.4, gain=0.14), title)
    elif mood == "curious_pluck":
        chords_over(bus, dur, PROG_MINOR, bar * 2, 1200, 0.08, attack=2.5)
        pat = [62, 69, 65, 69, 62, 70, 65, 70, 60, 67, 64, 67, 60, 67, 64, 72]
        t, k = 0.6, 0
        while t < dur - 1.5:
            if k % 8 != 7:
                bus.add(pluck(pat[k % len(pat)] - 12, 0.5 + 0.15 * (k % 4 == 0)), t, pan=0.25 * np.sin(k))
            t += beat / 2
            k += 1
    elif mood == "wonder":
        chords_over(bus, dur, PROG_WARM, bar * 2, 1500, 0.11, attack=2.0)
        for k, t in enumerate(np.arange(1.0, dur - 3, beat)):
            ch = PROG_WARM[int(t // (bar * 2)) % 4]
            bus.add(piano(ch[1 + k % 3] + 12, 0.32, 2.5), t, pan=0.3 * ((k % 3) - 1))
        for t in acc:
            motif_at(bus, t, beat, warm=True, vel=0.5)
    elif mood == "dawn":
        bus.add(shimmer(dur, (86, 93), 0.025), 0)
        chords_over(bus, dur, [[50, 57, 62, 69], [46, 58, 62, 69], [53, 60, 65, 69], [48, 60, 64, 67]], bar * 2, 1300, 0.11, attack=3.0)
        for t in np.arange(3.0, dur - 4, bar):
            bus.add(piano(74 + [0, 3, -2, 7][int(t / bar) % 4], 0.35, 4.0), t, pan=0.2)
    elif mood == "investigation":
        bus.add(drone(38, dur, 0.14), 0)
        ticks(bus, 0, dur - 1, beat, 0.33)
        ostinato(bus, 0.0, dur - 1.5, beat, [50, 50, 53, 50, 52, 50, 57, 50], vel=0.42 + 0.2 * I)
        chords_over(bus, dur, PROG_DARK, bar * 2, 1400, 0.11)
        for t in np.arange(bar * 2, dur - 6, bar * 4):
            motif_at(bus, t, beat, vel=0.45, octave=-12)
        for t in acc:
            bus.add(timpani(45, 0.75), t)
            bus.add(pad([57, 64, 69, 73], 2.5, bright=2200, attack=0.05, gain=0.12), t)
    elif mood == "night":
        bus.add(drone(38, dur, 0.2), 0)
        bus.add(shimmer(dur, (81, 88), 0.018), 0)
        bus.add(pad([50, 57, 62, 65], dur, bright=1100, attack=4.0, gain=0.08), 0)
        for t in np.arange(1.0, dur - 1, beat * 2):
            bus.add(timpani(38, 0.14), t)
        for t in np.arange(bar * 2, dur - 6, bar * 6):
            motif_at(bus, t, beat * 1.5, vel=0.3)
        for t in np.arange(6.0, dur - 6, bar * 3):
            bus.add(piano(57, 0.28, 5.0), t, pan=-0.3)
            bus.add(piano(58, 0.22, 5.0), t + beat * 3, pan=0.3)
    elif mood == "signal_pulse":
        bus.add(drone(38, dur, 0.12), 0)
        chords_over(bus, dur, PROG_MINOR, bar * 2, 1400, 0.10)
        morse = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 0]
        t, k = 0.3, 0
        while t < dur - 1.5:
            if morse[k % 16]:
                bus.add(stacc(74 if k % 5 else 81, 0.22 * soft(t), length=beat / 4 * 0.6, bright=1800), t, pan=0.4)
            if k % 4 == 0:
                bus.add(stacc(50, 0.4 * soft(t) ** 0.5, length=beat * 0.5, bright=700), t)
            t += beat / 4
            k += 1
        for t in acc:
            motif_at(bus, t, beat, vel=0.45)
    elif mood == "analyst_build":
        bus.add(drone(38, dur, 0.16), 0)
        ostinato(bus, 0, dur - 1.0, beat, [50, 53, 57, 53], vel=0.4, div=4, ramp=(0.6, 1.4))
        chords_over(bus, dur, PROG_DARK, bar, 1100, 0.1)
        bus.add(brass([50, 57, 62, 65], dur - 2, 0.16), 0.5)
        bus.add(noise_swell(dur - 1.5, 0.05), 0)
        for t in acc:
            bus.add(timpani(38, 0.85), t)
    elif mood == "military":
        bus.add(drone(38, dur, 0.13), 0)
        chords_over(bus, dur, PROG_DARK, bar * 2, 1300, 0.11)
        t, k = 0.0, 0
        while t < dur - 1.5:
            pattern = [1, 0, 0.6, 0.5, 1, 0, 0.6, 0.4]
            if pattern[k % 8]:
                bus.add(snare(0.35 * pattern[k % 8]), t, pan=-0.3)
            if k % 8 == 0:
                bus.add(timpani(38, 0.5), t)
            t += beat / 2
            k += 1
        for t in np.arange(bar * 2, dur - 6, bar * 4):
            motif_at(bus, t, beat * 1.2, vel=0.4, octave=-12)
    elif mood == "riser":
        bus.add(noise_swell(dur, 0.08), 0)
        bus.add(brass([50, 57, 62, 69], dur, 0.2), 0)
        ostinato(bus, 0, dur - 0.2, beat, [50], vel=0.3, div=4, ramp=(0.4, 1.6))
    elif mood == "memorial":
        bus.add(pad([50, 57, 62], dur, bright=700, attack=4.0, gain=0.07), 0)
        seq = [(74, 2), (72, 1), (70, 1), (69, 4), (65, 2), (67, 1), (69, 1), (62, 4)]
        t, k = 1.2, 0
        while t < dur - 3:
            m, b = seq[k % len(seq)]
            bus.add(piano(m, 0.45, 5.0), t, pan=0.1)
            if b >= 2:
                bus.add(piano(m - 24 + (0 if m != 69 else -7), 0.3, 6.0), t, pan=-0.2)
            t += b * beat
            k += 1
    elif mood == "climax_build":
        bus.add(drone(38, dur, 0.17), 0)
        ticks(bus, 0, dur - 1, beat, 0.3)
        ostinato(bus, 0, dur - 0.5, beat, [50, 50, 57, 50, 58, 50, 57, 53], vel=0.45, ramp=(0.7, 1.25))
        chords_over(bus, dur, PROG_DARK, bar * 2, 1500, 0.12)
        for t in acc:
            bus.add(timpani(38, 0.8), t)
        for t in np.arange(bar * 4, dur - 8, bar * 8):
            bus.add(brass([50, 57, 62], bar * 2, 0.15), t)
    elif mood == "climax":
        bus.add(drone(38, dur, 0.2), 0)
        ostinato(bus, 0, dur - 0.3, beat, [50, 50, 57, 50, 58, 50, 61, 50], vel=0.55, div=4, ramp=(0.8, 1.5))
        chords_over(bus, dur, PROG_DARK, bar, 1500, 0.13, attack=0.6)
        t, k = 0.0, 0
        while t < dur - 0.3:
            if k % 8 == 0:
                bus.add(timpani(38, 0.45 + 0.25 * t / dur), t)
            if k % 2 == 1:
                bus.add(snare(0.25 + 0.3 * t / dur), t, pan=0.3)
            t += beat / 2
            k += 1
        bus.add(brass([50, 57, 62, 69], dur * 0.6, 0.22), dur * 0.4)
        for t in np.arange(bar * 2, dur - 4, bar * 4):
            motif_at(bus, t, beat, vel=0.5)
        bus.add(noise_swell(dur * 0.5, 0.07), dur * 0.5)
    elif mood == "suspense":
        bus.add(drone(38, dur, 0.18), 0)
        bus.add(pad([50, 57, 63, 68], dur, bright=1400, attack=2.5, gain=0.12), 0)  # D A Eb Ab: unresolved
        bus.add(shimmer(dur, (87, 92), 0.02), 0)
        for t in np.arange(2.0, dur - 3, bar):
            bus.add(piano(62, 0.25 * soft(t), 4.0), t, pan=-0.2)
    elif mood == "payoff":
        chords_over(bus, dur, PROG_WARM, bar * 2, 1900, 0.13, attack=1.2)
        ostinato(bus, 0.5, dur - 2, beat, [53, 60, 57, 60], vel=0.3, div=2, bright=1200)
        for k, t in enumerate(np.arange(1.0, dur - 8, bar * 4)):
            motif_at(bus, t, beat, warm=True, vel=0.6, octave=0 if k % 2 == 0 else -12)
        for t in acc:
            bus.add(timpani(41, 0.7), t)
    elif mood == "reflective":
        chords_over(bus, dur, PROG_MINOR, bar * 2, 1200, 0.09, attack=2.5)
        for k, t in enumerate(np.arange(1.0, dur - 3, beat)):
            ch = PROG_MINOR[int(t // (bar * 2)) % 4]
            if k % 4 != 3:
                bus.add(piano(ch[1 + k % 3] + 12, 0.3, 3.0), t, pan=0.3 * ((k % 3) - 1))
        for t in acc:
            motif_at(bus, t, beat, vel=0.45)
    elif mood == "outro_theme":
        bus.add(drone(38, dur, 0.14), 0)
        ticks(bus, 0, dur - 6, beat, 0.28)
        chords_over(bus, dur, PROG_MINOR, bar * 2, 1300, 0.12, attack=2.0)
        mt = [m - seg["start"] for m in seg.get("motif_times", [])]  # optional absolute motif entries (E4 v2)
        motif_at(bus, mt[0] if mt else 1.0, beat, vel=0.6)
        motif_at(bus, mt[1] if mt else 1.0 + bar * 2, beat, vel=0.5, octave=-12)
        if len(mt) > 2:
            motif_at(bus, mt[2], beat, vel=0.5)
        elif not mt and dur > bar * 4 + 6:
            motif_at(bus, 1.0 + bar * 4, beat * 1.3, vel=0.45)
    else:
        raise SystemExit(f"unknown mood {mood}")

    x = hp(bus.x, 32)
    x = reverb(x, 0.30 if mood not in ("climax", "military") else 0.22)
    # gentle overall tilt: keep the 2–4 kHz voice band light (mix_doc adds a further dip)
    x = x - 0.35 * bp(x, 2000, 4000)
    # fades
    n = len(x)
    fi, fo = int(0.05 * SR), int(min(1.5, seg.get("tail", 1.5)) * SR)
    x[:fi] *= np.linspace(0, 1, fi)[:, None]
    x[n - fo:] *= np.linspace(1, 0, fo)[:, None]
    meter = pyln.Meter(SR)
    L = meter.integrated_loudness(x) if n > SR * 0.5 else -30
    x *= 10 ** ((-18 - L) / 20)
    pk = np.max(np.abs(x))
    if pk > 0.89:
        x = np.tanh(x / pk * 1.2) / np.tanh(1.2) * 0.89
    return x, L


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    out = plan["out_dir"]
    os.makedirs(out, exist_ok=True)
    rep = []
    for seg in plan["segments"]:
        x, L = render(seg)
        p = os.path.join(out, f"score_{seg['id']}_{seg['mood']}.wav")
        sf.write(p, x.astype(np.float32), SR, subtype="PCM_24")
        rep.append({**seg, "file": p, "raw_lufs": round(float(L), 1), "dur": round(len(x) / SR, 2)})
        print(f"✔ {seg['id']} {seg['mood']:<15} {seg['start']:7.1f}–{seg['end']:7.1f}  {len(x)/SR:6.1f}s")
    json.dump(rep, open(os.path.join(out, "score_report.json"), "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
