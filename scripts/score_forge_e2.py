#!/usr/bin/env python3
"""score_forge_e2.py: original procedural score for E2 «محاكمة القهوة» (Riwaq). 100 % original, no samples.

One composition across 5 cities and 164 years: every segment shares the tonic D and one
leitmotif (the «coffee theme», maqam Hijaz on D = D Eb F# G A Bb C). Hijaz on D uses the same
notes as G harmonic minor, so London's harpsichord quotes the theme with no change of notes.
Yemen's Sufi nights use maqam Bayati on D, with a true quarter-flat E (63.5).

Instruments (synthesised additively; exact tuning):
  ney        breathy end-blown flute: pitched breath noise, legato glides, delayed vibrato
  daf        frame drum: doum (centre, pitched sweep), tek (edge, below 2 kHz), jingle sizzle (6–10 kHz)
  qanun      plucked zither with 3 detuned strings per course and tremolo
  saz        metal-strung long-neck lute with an octave course and slight inharmonicity
  oud        warm fretless lute (dark low-pass)
  harpsichord two choirs (8' + 4'), quill click
  strings    score_forge pad / staccato (low strings, baroque strings)
Space: score_forge synthetic hall. Each segment is normalised to −18 LUFS; mix_doc.py sets
the bed under the voice and ducks it. Voice band: −35 % at 2–4 kHz in every segment.

Usage: /tmp/venv/bin/python scripts/score_forge_e2.py plan.json [--only s01,s02]
"""
import json
import os
import sys
import zlib

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import score_forge as SF  # noqa: E402
from score_forge import SR, Bus, bp, brass, drone, env, hp, hz, lp, noise_swell, pad, shimmer, stacc, tick, timpani  # noqa: E402

RNG = np.random.default_rng(1511)
SF.RNG = np.random.default_rng(1675)

# ───────────────────────── scales, chords, theme ─────────────────────────
HIJAZ = [74, 75, 78, 79, 81, 82, 84]          # D Eb F# G A Bb C
BAYATI = [62, 63.5, 65, 67, 69, 70, 72]       # D E-half-flat F G A Bb C


def deg(scale, d):
    return scale[d % 7] + 12 * (d // 7)


CH = {"D": [50, 57, 62, 66], "Eb": [51, 58, 63, 67], "Cm": [48, 55, 60, 63], "Gm": [43, 50, 55, 58],
      "Bb": [46, 53, 58, 62], "F": [53, 57, 60, 65], "G": [43, 50, 55, 59], "A": [45, 52, 57, 61],
      "D5": [50, 57, 62, 69], "Dm": [50, 57, 62, 65]}
P_HIJAZ = [CH["D"], CH["Eb"], CH["Cm"], CH["D"]]
P_DARK = [CH["D5"], CH["Cm"], CH["Eb"], CH["D5"]]
P_WARM = [CH["Bb"], CH["F"], CH["Gm"], CH["D"]]
P_LONDON = [CH["Gm"], CH["D"], CH["Gm"], CH["Cm"], CH["Gm"], CH["D"], CH["Eb"], CH["D"]]
P_BRIGHT = [CH["G"], CH["D"], CH["G"], CH["D"]]

THEME = [(69, 1), (67, .5), (66, .5), (67, 1), (63, 1), (62, 2), (62, .5), (63, .5), (66, 1), (67, 1), (69, 1), (70, .5), (69, 2.5)]
CADENCE = [(70, 1), (69, .5), (67, .5), (66, 1), (63, 1), (62, 3)]
HEAD = THEME[:6]


def tr(notes, k):
    return [(None if m is None else m + k, b) for m, b in notes]


# ───────────────────────── instruments ─────────────────────────
def pluck_add(m, dur, vel=0.6, nh=14, tilt=1.1, tau=1.8, tau_tilt=0.5, pos=0.13, inh=0.0, click=0.1,
              lpf=6000, choirs=((0, 1.0),)):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    f = hz(m)
    for cents, g in choirs:
        fc = f * 2 ** (cents / 1200)
        for k in range(1, nh + 1):
            fk = fc * k * np.sqrt(1 + inh * k * k)
            if fk > min(lpf * 1.6, 15000):
                break
            amp = abs(np.sin(np.pi * k * pos)) / k ** tilt
            tk = tau / (1 + tau_tilt * (k - 1))
            s += g * amp * np.sin(2 * np.pi * fk * t + RNG.random() * 6.283) * np.exp(-t / tk)
    s *= np.minimum(1, t / 0.0015)
    if click:
        nc = int(0.006 * SR)
        s[:nc] += click * RNG.standard_normal(nc) * np.exp(-np.arange(nc) / (0.0015 * SR))
    fo = min(n, int(0.06 * SR))
    s[n - fo:] *= np.linspace(1, 0, fo)
    return lp(s, lpf) * vel * 0.3


def qanun(m, vel=0.55, dur=2.4):
    return pluck_add(m, dur, vel, nh=16, tilt=1.0, tau=2.0, tau_tilt=0.35, pos=0.11, click=0.12, lpf=6500,
                     choirs=((-4, 0.55), (0, 0.5), (4, 0.55)))


def saz(m, vel=0.55, dur=1.8):
    return pluck_add(m, dur, vel, nh=20, tilt=0.95, tau=1.3, tau_tilt=0.45, pos=0.07, inh=0.00008, click=0.18,
                     lpf=6800, choirs=((-5, 0.55), (5, 0.55), (1200, 0.22)))


def oud(m, vel=0.55, dur=1.6):
    return pluck_add(m, dur, vel, nh=12, tilt=1.3, tau=1.0, tau_tilt=0.6, pos=0.18, click=0.10, lpf=3000,
                     choirs=((-3, 0.6), (3, 0.6)))


def harpsi(m, vel=0.5, dur=1.5):
    return pluck_add(m, dur, vel, nh=24, tilt=0.8, tau=1.4, tau_tilt=0.22, pos=0.09, click=0.3, lpf=7500,
                     choirs=((0, 0.62), (1203, 0.28)))


def ney_phrase(notes, beat, vel=0.5, vib=5.0, breath=0.24, bright=6090):
    """Legato ney phrase. notes = [(midi|None, beats)]; None = breath rest."""
    durs = [b * beat for _, b in notes]
    total = sum(durs) + 0.8
    n = int(total * SR)
    f0 = np.zeros(n)
    amp = np.zeros(n)
    onsets = []
    pos, prev, lastf = 0.0, None, hz(62)
    for (m, b), d in zip(notes, durs):
        i0, i1 = int(pos * SR), min(n, int((pos + d) * SR))
        L = i1 - i0
        if m is None or L <= 0:
            f0[i0:i1] = lastf
            prev = None
            pos += d
            continue
        f = hz(m)
        seg = np.full(L, f)
        if prev:
            g = min(int(0.08 * SR), L)
            seg[:g] = np.geomspace(prev, f, g)
        tt = np.arange(L) / SR
        vd = 0.0065 * np.clip((tt - 0.28) / 0.45, 0, 1)
        seg *= 1 + vd * np.sin(2 * np.pi * (vib + 0.4 * RNG.random()) * tt + RNG.random() * 6)
        f0[i0:i1] = seg
        a = np.ones(L)
        att = min(L, int((0.05 if prev else 0.16) * SR))
        a[:att] = np.linspace(0.45 if prev else 0.0, 1, att)
        a *= 0.82 + 0.18 * np.sin(np.pi * np.clip(tt / max(d, 0.1), 0, 1))
        if not prev:
            onsets.append(i0)
        amp[i0:i1] = a
        prev, lastf = f, f
        pos += d
    f0[int(pos * SR):] = lastf
    amp = np.clip(lp(amp, 18), 0, None)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    tone = np.sin(ph) + 0.30 * np.sin(2 * ph + 0.3) + 0.16 * np.sin(3 * ph + 0.9) + 0.05 * np.sin(4 * ph)
    nz = RNG.standard_normal(n)
    pitched = bp(nz * (0.55 + 0.45 * np.sin(ph)), 350, 3200)
    hiss = bp(nz, 1500, 6000) * 0.25
    out = tone * (1 - breath) + (pitched * 2.2 + hiss) * breath
    for i0 in onsets:  # breath chiff
        k = min(n - i0, int(0.07 * SR))
        out[i0:i0 + k] += bp(RNG.standard_normal(k), 800, 3000) * np.exp(-np.arange(k) / (0.02 * SR)) * 0.5
    out = lp(out * amp, bright)
    return out * vel * 0.22


def ison(dur, gain=0.12):
    """drone: light D2 + D3 ison (keeps the floor without mud)."""
    return drone(38, dur, gain * 0.45) + drone(50, dur, gain * 0.75)


def doum(vel=0.7):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    f = 96 + 45 * np.exp(-t / 0.03)
    s = 0.55 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18)
    s += 0.6 * np.sin(2 * np.pi * 182 * t) * np.exp(-t / 0.06) + 0.25 * np.sin(2 * np.pi * 297 * t) * np.exp(-t / 0.04)
    s += 0.45 * bp(RNG.standard_normal(n), 250, 1400) * np.exp(-t / 0.025)
    return s * vel * 0.5


def tek(vel=0.5, jingle=True):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    s = bp(RNG.standard_normal(n), 650, 1850) * np.exp(-t / 0.016) * 1.1 + 0.35 * np.sin(2 * np.pi * 345 * t) * np.exp(-t / 0.05)
    if jingle:
        s += hp(RNG.standard_normal(n), 6200) * np.exp(-t / 0.11) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t)) * 0.30
    return s * vel * 0.45


PAT = {  # (cycle beats, [(pos, kind, vel)])  D=doum T=tek t=light tek
    "maqsum": (4, [(0, "D", 1), (.5, "T", .8), (1.5, "T", .7), (2, "D", .9), (3, "T", .8), (3.5, "t", .4)]),
    "baladi": (4, [(0, "D", 1), (.5, "D", .75), (1.5, "T", .7), (2, "D", .9), (3, "T", .8)]),
    "sufi": (4, [(0, "D", 1), (2, "D", .55), (3, "t", .45)]),
    "heart": (2, [(0, "D", 1), (.38, "D", .55)]),
    "caravan": (3, [(0, "D", 1), (1, "t", .45), (1.5, "T", .6), (2, "D", .7), (2.5, "t", .4)]),
    "riot": (2, [(0, "D", 1), (.5, "T", .7), (.75, "t", .5), (1, "D", .85), (1.5, "T", .8), (1.75, "t", .5)]),
    "ticks": (2, [(0, "t", .5), (.5, "t", .3), (1, "T", .45), (1.5, "t", .3)]),
}


def drum(bus, a, b, beat, pat, vel=0.6, ramp=None, human=0.007, jingle=True):
    L, hits = PAT[pat]
    t0 = a
    while t0 < b - 1e-6:
        for p, k, v in hits:
            t = t0 + p * beat
            if t >= b:
                break
            vv = vel * v
            if ramp:
                vv *= ramp[0] + (ramp[1] - ramp[0]) * (t - a) / max(1e-6, b - a)
            sig = doum(vv) if k == "D" else tek(vv if k == "T" else vv * 0.6, jingle and k == "T")
            bus.add(sig, max(0, t + RNG.normal(0, human)), pan=-0.08 if k == "D" else 0.18)
        t0 += L * beat


def roll(bus, a, b, vel=0.5, rate0=6, rate1=18):
    t = a
    while t < b:
        x = (t - a) / max(1e-6, b - a)
        bus.add(tek(vel * (0.3 + 0.7 * x), jingle=True), t, pan=0.1)
        t += 1 / (rate0 + (rate1 - rate0) * x)


def hit(bus, t, vel=1.0, low=True):
    """reveal hit: doum + timpani + short low-string swell."""
    bus.add(doum(vel), t)
    if low:
        bus.add(timpani(38, vel * 0.5), t)
    bus.add(pad(CH["D5"], 2.2, bright=1305, attack=0.03, release=1.6, gain=0.10 * vel), t)


def play(bus, inst, notes, t0, beat, vel=0.5, pan=0.0, ring=1.6):
    t = t0
    for m, b in notes:
        if m is not None:
            bus.add(inst(m, vel, max(ring, b * beat + 0.6)), t, pan=pan)
        t += b * beat
    return t


def trem(bus, inst, m, t, dur, vel=0.4, rate=11.0, pan=0.1):
    k = 0
    while k / rate < dur:
        sw = np.sin(np.pi * (k / rate) / dur)
        bus.add(inst(m, vel * (0.55 + 0.45 * sw) * (1 if k % 2 == 0 else 0.8), 0.7), t + k / rate, pan=pan)
        k += 1


def ost(bus, inst, a, b, beat, notes, div=2, vel=0.45, ramp=None, pan=0.0, ring=0.9):
    step, t, k = beat / div, a, 0
    while t < b - 1e-6:
        v = vel * (1.2 if k % len(notes) == 0 else 1.0)
        if ramp:
            v *= ramp[0] + (ramp[1] - ramp[0]) * (t - a) / max(1e-6, b - a)
        m = notes[k % len(notes)]
        if m is not None:
            bus.add(inst(m, v, ring), t, pan=pan + (0.12 if k % 2 else -0.12))
        t += step
        k += 1


def chords(bus, a, b, prog, bar, bright=1740, gain=0.10, attack=1.6):
    t, i = a, 0
    while t < b - 0.05:
        d = min(bar, b - t)
        bus.add(pad(prog[i % len(prog)], d, bright=bright, attack=attack, gain=gain), t)
        t += bar
        i += 1


def taqsim(scale, beat, total_s, rng, lo=0, hi=9, start=4, ends=(0, 4, 7), rest=(1.0, 2.0)):
    """improvised-sounding ney line (seeded): stepwise motion, long phrase endings on tonic/dominant."""
    notes, d, t = [], start, 0.0
    while t < total_s - 3 * beat:
        for _ in range(int(rng.integers(3, 7))):
            d = int(np.clip(d + rng.choice([-2, -1, -1, 1, 1, 2, 0]), lo, hi))
            b = float(rng.choice([0.5, 0.5, 1, 1, 1.5, 2]))
            notes.append((deg(scale, d), b))
            t += b * beat
        d = int(rng.choice(ends))
        b = float(rng.choice([2.5, 3, 4]))
        notes.append((deg(scale, d), b))
        r = float(rng.uniform(*rest))
        notes.append((None, r))
        t += (b + r) * beat
    return notes


# ───────────────────────── moods ─────────────────────────
def render(seg):
    dur = seg["end"] - seg["start"] + seg.get("tail", 1.5)
    body = seg["end"] - seg["start"]
    beat = 60.0 / seg.get("bpm", 80)
    bar = 4 * beat
    mood = seg["mood"]
    rng = np.random.default_rng(zlib.crc32(seg["id"].encode()))
    bus = Bus(dur)
    acc = [a - seg["start"] for a in seg.get("accents", []) if seg["start"] <= a < seg["end"]]

    if mood == "night_circle":            # cold open: night, a cup passes, a man approaches
        bus.add(ison(dur, 0.12), 0)
        bus.add(shimmer(dur, (81, 86), 0.012), 0)
        bus.add(ney_phrase(taqsim(BAYATI, beat, body - 4, rng, lo=0, hi=7), beat, 0.42), 1.2, pan=0.1)
        drum(bus, 8.4, body - 1, beat, "heart", vel=0.30, ramp=(0.6, 1.2), jingle=False)
        chords(bus, 15.0, body, [CH["D5"], CH["Cm"]], bar * 2, bright=1232, gain=0.07, attack=3)
    elif mood == "title_theme":           # «المتهم… الفنجان» hit → the coffee theme
        hit(bus, 0.0, 1.0)
        bus.add(ison(dur, 0.12), 0)
        chords(bus, 1.0, body, P_HIJAZ, bar, bright=1885, gain=0.10)
        drum(bus, 2.0 * beat, body - 1, beat, "maqsum", vel=0.42, ramp=(0.6, 1.1))
        t = play(bus, lambda m, v, d: qanun(m, v, d), [(74, .5), (69, .5)], 1.0, beat, 0.3)
        tn = bar * 1.5
        bus.add(ney_phrase(THEME, beat, 0.55), tn, pan=0.08)
        tn2 = tn + sum(b for _, b in THEME) * beat + beat
        if tn2 + 9 * beat < body:
            play(bus, qanun, THEME[:6] + CADENCE[-3:], tn2, beat, 0.42, pan=-0.2)
            bus.add(ney_phrase(tr(THEME[:6], -12) + CADENCE[-3:], beat, 0.42), tn2, pan=0.15)
        for a in acc[1:]:
            bus.add(doum(0.7), a)
    elif mood == "sufi_night":            # Sufi dhikr circles awake till dawn (Bayati, no chant)
        bus.add(ison(dur, 0.11), 0)
        bus.add(pad([50, 57, 62], dur, bright=1015, attack=4, release=3, gain=0.07), 0)
        drum(bus, bar, body - 1, beat, "sufi", vel=0.28, jingle=False)
        bus.add(ney_phrase(taqsim(BAYATI, beat, body - 3, rng, lo=0, hi=9, start=2), beat, 0.5), 0.8, pan=0.05)
        bus.add(shimmer(dur, (86, 93), 0.010), 0)
    elif mood == "legend_light":          # the dancing-goats legend → «the certain thing…»
        drum(bus, 0, body - 1, beat, "ticks", vel=0.35, jingle=False)
        ost(bus, oud, 0, body * 0.55, beat, [62, None, 69, 67, None, 65, 63.5, None], div=2, vel=0.42)
        ost(bus, oud, body * 0.55, body - 1, beat, [50, None, 57, None], div=2, vel=0.38)
        chords(bus, body * 0.5, body, [CH["D5"]], bar * 4, bright=1160, gain=0.06, attack=2.5)
        play(bus, lambda m, v, d: qanun(m, v, d), [(74, 1), (72, .5), (70, .5), (69, 2)], 2 * bar, beat, 0.30, pan=0.3)
    elif mood == "caravan":               # Mocha → caravans north to Mecca (6/8 lilt)
        bus.add(ison(dur, 0.10), 0)
        drum(bus, 0, body - 1, beat, "caravan", vel=0.4, ramp=(0.7, 1.0))
        ost(bus, oud, 0, body - 1, beat, [50, 57, 62, 57, 63.5, 57], div=2, vel=0.36)
        chords(bus, 0, body, [CH["D5"], CH["Cm"]], beat * 6, bright=1450, gain=0.07)
        bus.add(ney_phrase(tr(HEAD, 0) + [(None, 2)] + taqsim(BAYATI, beat, body * 0.5, rng, lo=2, hi=8), beat, 0.45), bar, pan=0.1)
    elif mood == "market":                # coffee-houses in Mecca: talk, chess, music
        drum(bus, 0, body - 1, beat, "maqsum", vel=0.36)
        ost(bus, oud, 0, body - 1, beat, [50, 62, 57, 62, 51, 62, 57, 62], div=2, vel=0.32)
        ost(bus, qanun, bar * 2, body - 1, beat, [74, 72, 70, 69, 70, 69, 67, 66], div=2, vel=0.22, pan=0.25)
        chords(bus, 0, body, [CH["D"], CH["Cm"]], bar * 2, bright=1595, gain=0.06)
    elif mood == "council":               # Khayr Beg sees the cup, summons the council
        bus.add(ison(dur, 0.13), 0)
        chords(bus, 0, body, P_DARK, bar, bright=1232, gain=0.12, attack=2.2)
        drum(bus, bar, body - 1, beat * 2, "heart", vel=0.38, jingle=False)
        ost(bus, stacc, bar * 2, body - 1, beat, [50, 50, 62, 50, 51, 50, 62, 50], div=2, vel=0.30, ring=0.4)
        for a in acc:
            bus.add(timpani(38, 0.6), a)
    elif mood == "testimony":             # the physicians testify: «cold and dry» — pressure builds
        bus.add(ison(dur, 0.12), 0)
        chords(bus, 0, body, P_HIJAZ, bar, bright=1377, gain=0.11)
        ost(bus, stacc, 0, body - 1, beat, [50, 62, 50, 63, 50, 62, 50, 66], div=2, vel=0.36, ramp=(0.7, 1.3), ring=0.4)
        drum(bus, 0, body - 1, beat, "heart", vel=0.36, ramp=(0.7, 1.3), jingle=False)
        for a in acc:
            hit(bus, a, 0.6, low=True)
    elif mood == "lone_voice":            # the mufti alone against the room
        bus.add(ison(dur, 0.10), 0)
        bus.add(pad([50, 57], dur, bright=942, attack=3, release=2, gain=0.07), 0)
        bus.add(ney_phrase([(69, 3), (67, 1), (66, 1), (67, 3), (None, 1.5), (63, 2), (62, 4)], beat, 0.42), 1.0)
    elif mood == "ban_fire":              # the crier: coffee is banned → beans burn in the streets
        hit(bus, 0.0, 1.0)
        bus.add(ison(dur, 0.14), 0)
        bus.add(brass([50, 57, 63], min(9, body * 0.4), 0.13), 0.5)
        drum(bus, beat, body - 4, beat, "baladi", vel=0.5, ramp=(0.8, 1.1))
        ost(bus, stacc, beat, body - 4, beat, [50, 50, 62, 51, 50, 50, 62, 54], div=2, vel=0.36, ring=0.4)
        chords(bus, 0, body, P_DARK, bar, bright=1305, gain=0.10)
        bus.add(noise_swell(4, 0.04), body - 4)
        roll(bus, body - 4, body - 0.3, vel=0.4)
        for a in acc:
            bus.add(timpani(38, 0.7), a)
    elif mood == "cairo_answer":          # the answer arrives from Cairo
        bus.add(ison(dur, 0.10), 0)
        chords(bus, 0, body, [CH["Cm"], CH["D"]], bar * 2, bright=1522, gain=0.10, attack=2.2)
        trem(bus, qanun, 69, 1.0, 3.0, 0.32)
        trem(bus, qanun, 66, bar * 2 + 1, 3.0, 0.30)
        drum(bus, bar, body - 1, beat * 2, "heart", vel=0.26, jingle=False)
    elif mood == "zamzam":                # «even Zamzam water…» — hushed revelation
        hit(bus, 0.0, 0.7, low=False)
        trem(bus, qanun, 74, 0.05, 2.5, 0.34, pan=0.2)
        bus.add(pad([50, 57, 62, 66, 69], dur, bright=1450, attack=3, release=3, gain=0.08), 0.5)
        bus.add(shimmer(dur, (86, 90), 0.016), 0)
        for a in acc[1:]:
            bus.add(doum(0.5), a)
            trem(bus, qanun, 62, a, 2.0, 0.28, pan=-0.2)
    elif mood == "resolution":            # the ban falls; Mecca drinks openly; Hattox's reading
        chords(bus, 0, body, P_WARM, bar, bright=1740, gain=0.09)
        drum(bus, 0, body - 1, beat, "sufi", vel=0.28, jingle=True)
        play(bus, qanun, THEME, bar, beat, 0.40, pan=-0.15)
        bus.add(ney_phrase(tr(THEME[6:], 0) + CADENCE, beat, 0.40), bar * 5, pan=0.15)
        ost(bus, oud, bar * 9, body - 1, beat, [46, 53, 58, 53], div=1, vel=0.30)
        for a in acc[1:]:
            trem(bus, qanun, 69, a, 2.4, 0.3)
    elif mood == "unrest":                # Ibn ʿArraq closes Mecca's houses; a Cairo preacher thunders
        bus.add(ison(dur, 0.12), 0)
        drum(bus, 0, body - 1, beat, "baladi", vel=0.42, ramp=(0.5, 1.1))
        ost(bus, stacc, bar, body - 1, beat, [50, 50, 62, 50, 51, 50, 63, 50], div=2, vel=0.32, ramp=(0.6, 1.2), ring=0.4)
        chords(bus, 0, body, P_DARK, bar, bright=1305, gain=0.10)
        bus.add(noise_swell(4, 0.035), body - 4)
    elif mood == "riot":                  # the mob smashes the coffee-houses; the street judges
        bus.add(ison(dur, 0.13), 0)
        drum(bus, 0, body - 0.5, beat, "riot", vel=0.55)
        ost(bus, stacc, 0, body - 0.5, beat, [50, 62, 50, 63, 50, 62, 51, 66], div=4, vel=0.32, ring=0.25)
        ost(bus, saz, 0, body - 0.5, beat, [62, 63, 66, 63], div=2, vel=0.26, pan=0.3, ring=0.6)
        chords(bus, 0, body, P_HIJAZ, bar, bright=1595, gain=0.10, attack=0.4)
        bus.add(brass([50, 57, 62, 66], body * 0.6, 0.12), body * 0.35)
    elif mood == "experiment":            # the judge's experiment: they drink, he watches → «not intoxicating»
        drum(bus, 0, body - 1, beat, "ticks", vel=0.32, jingle=False)
        ost(bus, oud, 0, body - 1, beat, [62, None, 66, None, 67, None, 66, 63], div=2, vel=0.32)
        chords(bus, 0, body, [CH["D5"], CH["Cm"]], bar * 2, bright=1305, gain=0.06)
        for a in acc:
            bus.add(pad(CH["D"], 6, bright=1885, attack=0.6, gain=0.09), a)
            play(bus, qanun, [(74, .5), (72, .5), (69, 2)], a, beat, 0.36)
    elif mood == "news_riser":            # news: the Ottoman sultan himself banned coffee → to Istanbul
        bus.add(ison(dur, 0.13), 0)
        chords(bus, 0, body, [CH["Eb"], CH["D"]], body / 2, bright=1305, gain=0.10)
        bus.add(brass([50, 57, 63, 66], body, 0.13), 0)
        bus.add(noise_swell(body, 0.045), 0)
        roll(bus, body * 0.35, body - 0.2, vel=0.45, rate0=5, rate1=20)
    elif mood == "istanbul":              # 1554, Tahtakale: Hakam & Shams open the first coffee-house
        drum(bus, 0, body - 1, beat, "maqsum", vel=0.42)
        ost(bus, qanun, 0, body - 1, beat, [62, 66, 67, 69, 70, 69, 67, 66, 67, 66, 63, 62, 63, 66, 67, 69], div=4, vel=0.24, pan=-0.25, ring=0.7)
        ost(bus, saz, 0, body - 1, beat, [50, None, 50, 62], div=2, vel=0.22, pan=0.3, ring=0.9)
        chords(bus, 0, body, P_HIJAZ, bar * 2, bright=1740, gain=0.07)
        t = bar * 2
        while t + 14 * beat < body:
            play(bus, saz, THEME[:6], t, beat, 0.40, pan=0.2)
            play(bus, saz, tr(THEME[6:], 0), t + 6 * beat, beat, 0.38, pan=0.2)
            t += bar * 5
        for a in acc:
            trem(bus, qanun, 74, a, 2.2, 0.32)
    elif mood == "fatwa_fire":            # Ebussuud's fatwas → 1633 fire, Murad IV, the night legend
        bus.add(ison(dur, 0.13), 0)
        chords(bus, 0, body, P_DARK, bar, bright=1232, gain=0.10, attack=2)
        f1 = acc[0] if acc else body * 0.3
        trem(bus, qanun, 62, 0.5, 3, 0.30)
        play(bus, qanun, [(70, 1), (69, 1), (67, 2), (66, 1), (63, 1), (62, 3)], bar, beat, 0.34)
        bus.add(brass([50, 57, 63, 66], 7, 0.15), max(0, f1 - 0.5))
        bus.add(timpani(38, 0.8), f1)
        drum(bus, f1, body - 1, beat * 2, "heart", vel=0.40, jingle=False)
        if len(acc) > 1:
            bus.add(ney_phrase([(69, 2), (70, 1), (69, 1), (67, 3), (None, 1), (66, 1), (63, 1), (62, 4)], beat, 0.40), acc[1] + 0.3, pan=0.15)
            ost(bus, saz, acc[1], body - 1, beat, [50, None, None, None], div=1, vel=0.28, ring=1.6)
    elif mood == "treasury":              # coffee wins: it pays the treasury (wry warmth)
        drum(bus, 0, body - 1, beat, "maqsum", vel=0.32)
        ost(bus, saz, 0, body - 1, beat, [62, 66, 69, 66], div=2, vel=0.24, pan=0.25)
        chords(bus, 0, body, [CH["D"], CH["G"], CH["D"], CH["A"]], bar, bright=1885, gain=0.07)
        play(bus, qanun, [(74, .5), (73, .5), (74, .5), (76, .5), (78, 2), (74, 2)], bar * 2, beat, 0.36)
    elif mood == "london":                # across the sea: London coffee-houses → the 1675 proclamation
        chords(bus, 0, body, P_LONDON, bar, bright=2465, gain=0.08, attack=0.5)
        t, i = 0.0, 0
        while t < body - 0.5:
            ch = P_LONDON[i % len(P_LONDON)]
            bass, up = ch[0] - 12 if ch[0] > 45 else ch[0], [c + 12 for c in ch[1:]]
            bus.add(harpsi(bass, 0.42, 1.6), t, pan=-0.2)
            for k, m in enumerate([up[0], up[2], up[1], up[2]] * 2):
                bus.add(harpsi(m, 0.30, 0.9), t + k * beat / 2, pan=0.2)
            t += bar
            i += 1
        play(bus, lambda m, v, d: pad([m], d, bright=2610, attack=0.12, release=0.6, voices=3, gain=0.10), tr(THEME, 12), bar * 2, beat, 1.0, ring=0.5)
        for a in acc:
            bus.add(timpani(43, 0.6), a)
    elif mood == "echo":                  # «do you hear the echo?» — the theme crosses cultures
        chords(bus, 0, body, [CH["Gm"], CH["D"]], bar * 2, bright=1595, gain=0.09)
        play(bus, harpsi, [(74, .5), (69, .5), (70, .5), (66, .5)], 0.4, beat, 0.30)
        bus.add(ney_phrase(HEAD + [(None, 1)], beat, 0.42), bar, pan=0.15)
        play(bus, harpsi, tr(HEAD, 12), bar * 2.5, beat, 0.24, pan=-0.2)
        bus.add(noise_swell(4, 0.03), body - 4)
    elif mood == "ten_days":              # Jan 8, 1676: the king backs down in ten days
        hit(bus, 0.0, 0.8, low=True)
        chords(bus, 0.8, body, P_BRIGHT, bar, bright=2465, gain=0.08, attack=0.6)
        t, i = 0.8, 0
        while t < body - 0.3:
            ch = P_BRIGHT[i % 4]
            for k, m in enumerate([ch[0], ch[2] + 12, ch[3] + 12, ch[2] + 12] * 2):
                bus.add(harpsi(m, 0.32, 0.9), t + k * beat / 2, pan=0.2 if k % 2 else -0.2)
            t += bar
            i += 1
        play(bus, harpsi, [(74, 1), (78, .5), (79, .5), (81, 2), (78, 1), (74, 2)], bar + 0.8, beat, 0.40, pan=0.1)
        for a in acc[1:]:
            bus.add(timpani(43, 0.35), a)
    elif mood == "verdict":               # today: why was it tried so many times? (ney reprise)
        bus.add(ison(dur, 0.10), 0)
        chords(bus, 0, body, P_WARM, bar * 2, bright=1522, gain=0.08, attack=2.5)
        bus.add(ney_phrase(THEME + [(None, 2)] + CADENCE, beat, 0.45), 1.5, pan=0.08)
        trem(bus, qanun, 62, body * 0.7, 3, 0.26)
        drum(bus, body * 0.4, body - 1, beat, "sufi", vel=0.22, jingle=False)
    elif mood == "question":              # «what new thing is on trial in our time?»
        bus.add(ison(dur, 0.11), 0)
        bus.add(pad([50, 57, 63], dur, bright=1087, attack=3, release=2, gain=0.07), 0)
        bus.add(shimmer(dur, (81, 87), 0.014), 0)
        for k, t in enumerate(np.arange(1.0, body - 1, bar)):
            bus.add(qanun([69, 66, 63, 67][k % 4], 0.30, 2.6), t, pan=0.25 * (1 if k % 2 else -1))
    elif mood == "outro_theme":           # «…it won the case» + music-only end screen: opening theme reprised
        bus.add(ison(dur, 0.11), 0)
        chords(bus, 0, body, P_HIJAZ, bar, bright=1812, gain=0.10)
        drum(bus, 0, body - bar, beat, "maqsum", vel=0.34, ramp=(0.7, 1.0))
        bus.add(ney_phrase(THEME[:6] + CADENCE, beat, 0.52), 0.6, pan=0.08)
        play(bus, qanun, THEME[:6] + CADENCE, 0.6, beat, 0.30, pan=-0.2)
        trem(bus, qanun, 62, body - bar * 1.2, bar, 0.30)
        bus.add(doum(0.7), body - 2.2)
        bus.add(pad(CH["D"], 3.0, bright=1595, attack=0.05, release=2.0, gain=0.10), body - 2.2)
    else:
        raise SystemExit(f"unknown mood {mood}")

    x = hp(bus.x, 38)
    x = SF.reverb(x, seg.get("wet", 0.30))
    x = x - 0.45 * lp(x, 110)                 # E1 lesson: never bass-heavy (phone check)
    x = x + 0.30 * bp(x, 700, 1900)           # instrument presence (below the voice band)
    x = x + 0.45 * hp(x, 5000)                # air: ney breath, daf jingles, harpsichord quill
    x = x - 0.35 * bp(x, 2000, 4000)          # leave the voice band to the voice
    n = len(x)
    fi, fo = int(0.03 * SR), int(min(1.5, seg.get("tail", 1.5)) * SR)
    x[:fi] *= np.linspace(0, 1, fi)[:, None]
    x[n - fo:] *= np.linspace(1, 0, fo)[:, None]
    L = pyln.Meter(SR).integrated_loudness(x)
    x *= 10 ** ((-18 - L) / 20)
    pk = np.max(np.abs(x))
    if pk > 0.89:
        x = np.tanh(x / pk * 1.2) / np.tanh(1.2) * 0.89
    return x, L


def main():
    plan = json.load(open(sys.argv[1], encoding="utf-8"))
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    out = plan["out_dir"]
    os.makedirs(out, exist_ok=True)
    rep = []
    for seg in plan["segments"]:
        p = os.path.join(out, f"score_{seg['id']}_{seg['mood']}.wav")
        if only and seg["id"] not in only:
            if os.path.exists(p):
                rep.append({**seg, "file": p})
            continue
        x, L = render(seg)
        sf.write(p, x.astype(np.float32), SR, subtype="PCM_24")
        lo = float(np.sqrt(np.mean(lp(x, 120) ** 2)) / (np.sqrt(np.mean(x ** 2)) + 1e-9))
        rep.append({**seg, "file": p, "raw_lufs": round(float(L), 1), "dur": round(len(x) / SR, 2), "low_ratio": round(lo, 2)})
        print(f"✔ {seg['id']} {seg['mood']:<14} {seg['start']:7.1f}–{seg['end']:7.1f}  {len(x)/SR:6.1f}s  low<120Hz {lo:.2f}", flush=True)
    json.dump(rep, open(os.path.join(out, "score_report.json"), "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
