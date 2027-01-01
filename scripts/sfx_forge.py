#!/usr/bin/env python3
"""sfx_forge.py — Riwaq documentary SFX pack v2 (original procedural audio).

Every sound is synthesised from noise/oscillators with deterministic seeds, so
the pack is fully reproducible and 100 % original (rights: original work, no
third-party material). Output: 48 kHz, 24-bit, stereo WAV + catalog CSV.

Design rules (brand 2.0 / documentary brief):
  * whoosh 400–500 ms with a slow rise and quick decay, so the energy peak lands
    ~60 % in. mix_doc starts it 15 ms before the cut.
  * risers 1–3 s that END at their peak (the hit or cut follows).
  * impacts are cinematic but soft: sub drop + body + air tail. No cartoon.
  * material sounds (paper, typewriter, quill, stamp) are built from many
    micro-events (granular), not loops, so no two hits are identical.
  * spot SFX are peak-normalised to −3 dBFS; mix_doc sets the final level.
    Ambiences are loudness-matched to about −30 LUFS and crossfade-looped.

Usage:
  /tmp/venv/bin/python scripts/sfx_forge.py OUT_DIR [--only name1,name2] [--list]
"""
import csv
import os
import sys
import wave

import numpy as np

SR = 48000
TAU = 2 * np.pi


# ───────────────────────── primitives ─────────────────────────
def rng(seed):
    return np.random.default_rng(seed)


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def white(n, r):
    return r.standard_normal(n)


def pink(n, r):
    """Voss-like pink noise via spectral 1/f shaping."""
    X = np.fft.rfft(r.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    X /= np.sqrt(f)
    y = np.fft.irfft(X, n)
    return y / (np.std(y) + 1e-12)


def brown(n, r):
    y = np.cumsum(r.standard_normal(n))
    y -= np.convolve(y, np.ones(4801) / 4801, mode="same")  # remove drift
    return y / (np.std(y) + 1e-12)


def fft_filter(x, shape_fn):
    """Static zero-phase filter: multiply the spectrum by shape_fn(freqs)."""
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(X * shape_fn(f), n)


def bandpass(x, lo, hi, order=2.0):
    def s(f):
        hp = 1 / (1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
        lp = 1 / (1 + (f / hi) ** (2 * order))
        return np.sqrt(hp * lp)
    return fft_filter(x, s)


def lowpass(x, fc, order=2.0):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))


def highpass(x, fc, order=2.0):
    return fft_filter(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order)))


def stft_shape(x, gain_fn, nfft=2048, hop=256):
    """Time-varying spectral shaping. gain_fn(t_sec, freqs) → gains per bin.
    Hann analysis/synthesis with overlap-add normalisation."""
    n = len(x)
    win = np.hanning(nfft)
    pad = np.concatenate([np.zeros(nfft), x, np.zeros(nfft)])
    out = np.zeros_like(pad)
    norm = np.zeros_like(pad)
    f = np.fft.rfftfreq(nfft, 1 / SR)
    for i in range(0, len(pad) - nfft, hop):
        seg = pad[i:i + nfft] * win
        t = (i + nfft / 2 - nfft) / SR
        Y = np.fft.rfft(seg) * gain_fn(t, f)
        out[i:i + nfft] += np.fft.irfft(Y, nfft) * win
        norm[i:i + nfft] += win ** 2
    out /= np.maximum(norm, 1e-6)
    return out[nfft:nfft + n]


def band_gain(fc, f, width_oct=1.0):
    """Gaussian band in log-frequency centred on fc, width in octaves (σ)."""
    return np.exp(-0.5 * (np.log2(np.maximum(f, 1) / fc) / width_oct) ** 2)


def env_adsr(n, a, d, s_lvl, r, curve=3.0):
    """Sample-domain envelope; a,d,r in seconds; sustain fills the rest."""
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    S = max(0, n - A - D - R)
    e = np.concatenate([
        np.linspace(0, 1, A, endpoint=False) ** (1 / 1.6) if A else np.zeros(0),
        1 - (1 - s_lvl) * (1 - np.exp(-curve * np.linspace(0, 1, D))) / (1 - np.exp(-curve)) if D else np.zeros(0),
        np.full(S, s_lvl),
        s_lvl * np.exp(-curve * np.linspace(0, 1, R)) if R else np.zeros(0),
    ])
    return np.pad(e, (0, max(0, n - len(e))))[:n]


def exp_decay(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def fade(x, fin=0.002, fout=0.01):
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a:
        x[..., :a] *= np.linspace(0, 1, a)
    if b:
        x[..., -b:] *= np.linspace(1, 0, b) ** 2
    return x


def conv(x, h):
    n = len(x) + len(h) - 1
    N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N)[:n]


def make_ir(seed, rt60=1.2, predelay=0.012, bright=6000, dark=1200, width=1.0):
    """Synthetic stereo room/hall IR: decaying noise whose high end dies faster."""
    r = rng(seed)
    n = int((rt60 * 1.3 + predelay) * SR)
    t = np.arange(n) / SR
    irs = []
    for ch in range(2):
        nz = r.standard_normal(n)
        tau = rt60 / 6.9
        nz *= np.exp(-t / tau)
        # frequency-dependent decay: cutoff glides bright→dark
        nz = stft_shape(nz, lambda tt, f: 1 / np.sqrt(1 + (f / (dark + (bright - dark) * np.exp(-max(tt, 0) / (tau * 1.5)))) ** 4), nfft=1024, hop=256)
        d = int(predelay * SR) + (0 if ch == 0 else int(0.0007 * SR * width))
        nz = np.concatenate([np.zeros(d), nz])[:n]
        irs.append(nz / (np.sqrt(np.sum(nz ** 2)) + 1e-12))
    # early reflections
    for k in range(6):
        dt = int((0.004 + 0.006 * k + r.random() * 0.003) * SR)
        g = 0.55 * (0.8 ** k)
        irs[k % 2][min(n - 1, int(predelay * SR) + dt)] += g
    return np.stack(irs)


def reverb(x_st, ir, wet=0.25):
    """x_st: (2, n). Returns (2, n + len(ir)) wet/dry mix."""
    out = []
    for ch in range(2):
        w = conv(x_st[ch], ir[ch])
        d = np.pad(x_st[ch], (0, len(w) - x_st.shape[1]))
        out.append((1 - wet) * d + wet * w * 0.6)
    return np.stack(out)


def pan(x, p):
    """Equal-power pan. p in [-1, 1] scalar or array (left = -1)."""
    th = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)])


def widen(x_st, amount=0.3, seed=0):
    """Decorrelate the side channel slightly with a short allpass-like delay."""
    m = (x_st[0] + x_st[1]) / 2
    s = (x_st[0] - x_st[1]) / 2
    d = int(0.011 * SR)
    s2 = s + amount * np.concatenate([np.zeros(d), m[:-d]])
    return np.stack([m + s2, m - s2])


def soft_clip(x, drive=1.5):
    return np.tanh(drive * x) / np.tanh(drive)


def peak_norm(x, db=-3.0):
    p = np.max(np.abs(x)) + 1e-12
    return x * (10 ** (db / 20) / p)


def rms_norm_lufs_approx(x_st, target=-30.0):
    """K-weighting approximation (shelf + HPF) → integrated loudness match."""
    def kw(ch):
        y = highpass(ch, 60, 1)
        return fft_filter(y, lambda f: 1 + 0.585 * (1 / (1 + (1500 / np.maximum(f, 1)) ** 2)))
    ms = np.mean([np.mean(kw(c) ** 2) for c in x_st])
    lufs = -0.691 + 10 * np.log10(ms + 1e-20)
    return x_st * 10 ** ((target - lufs) / 20)


def loopify(x_st, xf=2.0):
    """Crossfade tail into head for a seamless loop (equal-power)."""
    n = int(xf * SR)
    head, tail = x_st[:, :n], x_st[:, -n:]
    w = np.linspace(0, np.pi / 2, n)
    blended = tail * np.cos(w) + head * np.sin(w)
    return np.concatenate([blended, x_st[:, n:-n]], axis=1)


def dc_block(x_st, fc=20.0, loop=False):
    """Remove DC/sub-rumble without creating edge steps.
    One-shots: pad, HPF, crop, re-fade. Loops: circular FFT HPF (seam stays seamless)."""
    if loop:
        return np.stack([highpass(c, fc, 2) for c in x_st])
    pad = int(0.25 * SR)
    y = np.stack([highpass(np.pad(c, pad), fc, 2)[pad:-pad] for c in x_st])
    if np.max(np.abs(y[:, :8])) > 1e-3 or np.max(np.abs(y[:, -8:])) > 1e-3:
        y = fade(y, 0.0008, 0.004)
    return y


def write_wav(path, x_st):
    x = np.clip(x_st, -1, 1)
    if x.ndim == 1:
        x = np.stack([x, x])
    pcm = (x.T * (2 ** 23 - 1)).astype(np.int32)
    raw = np.frombuffer(pcm.astype("<i4").tobytes(), dtype=np.uint8).reshape(-1, 4)[:, :3]
    b24 = raw.tobytes()
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(b24)


# ───────────────────────── sound designs ─────────────────────────
def whoosh(seed, dur=0.46, f_lo=280, f_hi=2600, peak_at=0.6, body=0.35, pan_sweep=0.7, width=0.9):
    r = rng(seed)
    n = int(dur * SR)
    x = pink(n, r) * 0.6 + white(n, r) * 0.4
    tp = dur * peak_at

    def g(t, f):
        u = np.clip(t / dur, 0, 1)
        # centre frequency: rises to the peak then falls (air passing by)
        k = np.exp(-((t - tp) / (dur * 0.28)) ** 2)
        fc = f_lo + (f_hi - f_lo) * k
        return band_gain(fc, f, width) * (0.4 + 0.6 * k) + 0.02 * band_gain(fc * 2.2, f, 0.5) * u
    y = stft_shape(x, g, nfft=1024, hop=128)
    # amplitude: slow swell, fast release
    t = t_axis(dur)
    a = np.where(t < tp, (t / tp) ** 2.2, np.exp(-(np.abs(t - tp) / (dur * 0.16)) ** 1.3))
    y *= a
    if body:
        lowb = lowpass(pink(n, r), 180, 2) * a * body
        y = y + lowb
    p = np.linspace(-pan_sweep, pan_sweep, n)
    st = pan(y, p)
    st = widen(st, 0.25)
    st = reverb(st, make_ir(seed + 7, rt60=0.6, predelay=0.006), wet=0.18)[:, : n + int(0.22 * SR)]
    return fade(peak_norm(st, -3), 0.001, 0.12)


def whoosh_deep(seed, dur=0.5):
    """For WhipPan/map wipes: darker air + sub swell."""
    st = whoosh(seed, dur=dur, f_lo=160, f_hi=1400, peak_at=0.55, body=0.7, width=1.2)
    n = st.shape[1]
    t = np.arange(n) / SR
    sub = np.sin(TAU * (45 + 25 * np.exp(-((t - dur * 0.55) / 0.12) ** 2)) * t) * np.exp(-((t - dur * 0.55) / 0.13) ** 2) * 0.35
    st = st + np.stack([sub, sub])
    return fade(peak_norm(st, -3))


def riser(seed, dur=2.0):
    """Noise + shepard-like rising partials + accelerating tremolo; ends at peak."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    u = t / dur
    x = pink(n, r)

    def g(tt, f):
        uu = np.clip(tt / dur, 0, 1)
        fc = 300 * (8000 / 300) ** (uu ** 1.4)
        return band_gain(fc, f, 0.9)
    nz = stft_shape(x, g, nfft=1024, hop=128) * (u ** 2.2)
    # rising partials (each glides up 1 octave over the riser, log-gaussian weights)
    tone = np.zeros(n)
    for k in range(6):
        f0 = 110 * 2 ** k
        f = f0 * 2 ** (u ** 1.3)
        ph = TAU * np.cumsum(f) / SR
        w = np.exp(-0.5 * ((np.log2(f) - np.log2(880)) / 1.3) ** 2)
        tone += w * (np.sin(ph) + 0.3 * np.sin(2 * ph + 0.7))
    tone *= (u ** 1.8) * 0.18
    trem_rate = 3 + 22 * u ** 2
    trem = 0.75 + 0.25 * np.sin(TAU * np.cumsum(trem_rate) / SR)
    y = (nz * 0.9 + tone) * trem
    st = widen(pan(y, 0), 0.5)
    st = reverb(st, make_ir(seed + 3, rt60=1.4), wet=0.22)[:, :n + int(0.03 * SR)]
    return fade(peak_norm(st, -3), 0.05, 0.02)


def reverse_swell(seed, dur=1.1):
    """'Suck-in' before a reveal: reversed reverb tail of a soft hit."""
    r = rng(seed)
    hit = lowpass(white(int(0.04 * SR), r), 3000) * exp_decay(int(0.04 * SR), 0.01)
    st = reverb(np.stack([hit, hit]), make_ir(seed, rt60=dur * 1.2, predelay=0.0), wet=1.0)
    st = st[:, : int(dur * SR)][:, ::-1]
    return fade(peak_norm(st, -3), 0.03, 0.004)


def impact(seed, dur=2.8, f0=58, f1=32, bright=0.5):
    """Cinematic soft impact: sub drop + body thump + noise transient + hall tail."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    f = f1 + (f0 - f1) * np.exp(-t / 0.12)
    sub = np.sin(TAU * np.cumsum(f) / SR) * exp_decay(n, 0.55)
    body = lowpass(white(n, r), 260, 2) * exp_decay(n, 0.09) * 1.4
    trans = bandpass(white(n, r), 800, 6000) * exp_decay(n, 0.012) * bright
    y = soft_clip(sub * 0.9 + body + trans, 1.8)
    st = pan(y, 0)
    st = reverb(st, make_ir(seed + 11, rt60=2.2, predelay=0.02, bright=4000, dark=600), wet=0.3)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.3)


def stamp_hit(seed):
    """Rubber/wood document stamp on paper over a desk."""
    r = rng(seed)
    dur = 0.6
    n = int(dur * SR)
    t = t_axis(dur)
    thud = (np.sin(TAU * 140 * t) * 0.8 + np.sin(TAU * 230 * t + 1) * 0.35) * exp_decay(n, 0.045)
    desk = bandpass(white(n, r), 90, 600) * exp_decay(n, 0.06) * 0.9
    click = bandpass(white(n, r), 1800, 5000) * exp_decay(n, 0.004) * 0.7
    paper = bandpass(white(n, r), 1200, 7000) * exp_decay(n, 0.025) * 0.5
    y = soft_clip(thud + desk + click + paper, 1.4)
    st = pan(y, r.uniform(-0.1, 0.1))
    st = reverb(st, make_ir(seed + 5, rt60=0.45, predelay=0.004, bright=7000, dark=2500), wet=0.16)[:, :n]
    return fade(peak_norm(st, -3), 0.0003, 0.15)


def crackle_events(n, r, rate_fn, band=(1500, 9000), dur_ms=(0.4, 3.0), amp_sigma=0.8):
    """Granular micro-events (paper fibres, pen grains). rate_fn(t)->events/s."""
    y = np.zeros(n)
    t = 0.0
    T = n / SR
    while t < T:
        rate = max(rate_fn(t), 1e-3)
        t += r.exponential(1 / rate)
        if t >= T:
            break
        L = int(r.uniform(*dur_ms) * SR / 1000) + 8
        g = white(L, r) * np.exp(-np.arange(L) / (L / 4)) * np.exp(r.normal(0, amp_sigma))
        i = int(t * SR)
        j = min(n, i + L)
        y[i:j] += g[: j - i]
    return bandpass(y, *band)


def paper_rustle(seed, dur=1.4, intensity=1.0):
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    # gesture: two handling motions
    gest = np.exp(-((t - dur * 0.3) / (dur * 0.15)) ** 2) + 0.7 * np.exp(-((t - dur * 0.7) / (dur * 0.12)) ** 2)
    crack = crackle_events(n, r, lambda tt: 40 + 900 * intensity * np.interp(tt, t, gest), band=(1200, 10000))
    air = bandpass(pink(n, r), 400, 4000) * gest * 0.08
    y = crack * (0.3 + gest) + air
    st = widen(pan(y, r.uniform(-0.2, 0.2)), 0.35)
    st = reverb(st, make_ir(seed + 2, rt60=0.35, predelay=0.003), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.01, 0.06)


def paper_tear(seed, dur=0.85):
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    speed = np.clip(t / (dur * 0.25), 0, 1) * np.exp(-np.maximum(t - dur * 0.75, 0) / 0.05)
    crack = crackle_events(n, r, lambda tt: 200 + 5000 * np.interp(tt, t, speed), band=(700, 9000), dur_ms=(0.2, 1.5), amp_sigma=0.6)
    rip = bandpass(white(n, r), 300, 2500) * speed * 0.25
    y = crack * (0.2 + speed) + rip
    st = pan(y, np.linspace(-0.35, 0.35, n))
    st = reverb(st, make_ir(seed + 4, rt60=0.4), wet=0.12)[:, :n]
    return fade(peak_norm(st, -3), 0.004, 0.05)


def page_flip(seed, dur=0.55):
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    lift = crackle_events(n, r, lambda tt: 600 * np.exp(-((tt - 0.06) / 0.04) ** 2) + 20, band=(1500, 9000))
    air = whoosh(seed + 1, dur=dur * 0.7, f_lo=500, f_hi=3200, peak_at=0.55, body=0.0, pan_sweep=0.5)
    air = np.pad(air, ((0, 0), (int(0.05 * SR), 0)))[:, :n]
    if air.shape[1] < n:
        air = np.pad(air, ((0, 0), (0, n - air.shape[1])))
    land_i = int(dur * 0.78 * SR)
    slap = np.zeros(n)
    L = int(0.05 * SR)
    slap[land_i:land_i + L] = bandpass(white(L, r), 300, 5000) * exp_decay(L, 0.008)
    y = pan(lift * 0.6 + slap * 0.9, 0.1) + air * 0.45
    y = reverb(y, make_ir(seed + 9, rt60=0.35), wet=0.1)[:, :n]
    return fade(peak_norm(y, -3), 0.002, 0.05)


def _key(r, strength=1.0, kind="key"):
    """One typewriter strike: typebar slap + platen thock + mechanism rattle."""
    dur = 0.16
    n = int(dur * SR)
    t = t_axis(dur)
    f_body = r.uniform(900, 1300) if kind == "key" else r.uniform(500, 700)
    slap = bandpass(white(n, r), 2000, 9000) * exp_decay(n, 0.0025) * 1.2
    thock = (np.sin(TAU * f_body * t) + 0.5 * np.sin(TAU * f_body * 2.73 * t)) * exp_decay(n, 0.012) * 0.5
    low = bandpass(white(n, r), 120, 700) * exp_decay(n, 0.02) * 0.8
    rattle = bandpass(white(n, r), 3000, 8000) * exp_decay(n, 0.03) * 0.08
    y = (slap + thock + low + rattle) * strength
    return fade(y, 0.0002, 0.02)


def typewriter(seed, dur=3.0, cps=9.0, bell=False, ret=False):
    r = rng(seed)
    n = int((dur + (1.6 if ret else 0)) * SR)
    y = np.zeros(n)
    t = 0.05
    while t < dur - 0.15:
        k = _key(r, np.exp(r.normal(0, 0.25)), "space" if r.random() < 0.15 else "key")
        i = int(t * SR)
        y[i:i + len(k)] += k[: max(0, min(len(k), n - i))]
        gap = r.gamma(4, 1 / (cps * 4))
        if r.random() < 0.06:
            gap += r.uniform(0.15, 0.4)  # thinking pause
        t += gap
    if ret:
        y += carriage_return(seed + 1, bell=bell, n=n, at=dur)
    st = widen(pan(y, 0.05), 0.15)
    st = reverb(st, make_ir(seed + 13, rt60=0.5, predelay=0.005), wet=0.14)[:, :n]
    return fade(peak_norm(st, -3), 0.002, 0.05)


def carriage_return(seed, bell=True, n=None, at=0.0):
    r = rng(seed)
    total = n or int(1.6 * SR)
    y = np.zeros(total)
    i0 = int(at * SR)
    if bell:
        L = int(1.2 * SR)
        t = np.arange(L) / SR
        partials = [(2093, 1.0, 0.7), (2093 * 2.76, 0.4, 0.3), (2093 * 5.4, 0.18, 0.15), (2093 * 0.5, 0.12, 0.5)]
        b = sum(a * np.sin(TAU * f * t) * np.exp(-t / d) for f, a, d in partials)
        y[i0:i0 + L] += b[: max(0, min(L, total - i0))] * 0.35
    # ratchet: accelerating clicks while the carriage slides
    t = at + 0.25
    step = 0.035
    while t < at + 0.85 and int(t * SR) < total - 400:
        c = bandpass(white(300, r), 1500, 7000) * exp_decay(300, 0.002) * 0.5
        i = int(t * SR)
        y[i:i + 300] += c
        t += step
        step = max(step * 0.93, 0.012)
    # end stop thunk
    i = int((at + 0.9) * SR)
    if i < total - 4800:
        y[i:i + 4800] += _key(r, 1.4, "space")[:4800]
    return y


def quill_scratch(seed, dur=2.5):
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    # stroke envelope: pen-down segments of 0.08–0.35 s with lifts
    env = np.zeros(n)
    tt = 0.05
    while tt < dur - 0.1:
        L = r.uniform(0.08, 0.35)
        a, b = int(tt * SR), int(min(dur, tt + L) * SR)
        seg = np.sin(np.linspace(0, np.pi, b - a)) ** 0.6 * r.uniform(0.6, 1.0)
        env[a:b] = np.maximum(env[a:b], seg)
        tt += L + r.uniform(0.02, 0.18)
    fric = bandpass(white(n, r), 2500, 9000) * env * 0.35
    grains = crackle_events(n, r, lambda x: 30 + 1500 * np.interp(x, t, env), band=(3000, 11000), dur_ms=(0.15, 0.8))
    y = fric + grains * env
    st = pan(y, 0.15 * np.sin(TAU * 0.4 * t))
    st = reverb(st, make_ir(seed + 6, rt60=0.3), wet=0.1)[:, :n]
    return fade(peak_norm(st, -4), 0.01, 0.05)


def projector_loop(seed, dur=12.0):
    """16 mm projector: 24 Hz shutter clicks + motor hum + fan air (archive bed)."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    clicks = np.zeros(n)
    period = SR / 24
    k = 0
    while int(k * period) < n - 200:
        i = int(k * period + r.normal(0, 8))
        if 0 <= i < n - 200:
            clicks[i:i + 200] += bandpass(white(200, r), 1500, 6000) * exp_decay(200, 0.0012) * (0.8 + 0.2 * r.random())
        k += 1
    hum = 0.05 * np.sin(TAU * 100 * t) + 0.03 * np.sin(TAU * 200 * t + 1) + 0.02 * np.sin(TAU * 48 * t)
    fan = bandpass(pink(n, r), 200, 2500) * 0.12 * (1 + 0.05 * np.sin(TAU * 0.3 * t))
    flutter = 1 + 0.08 * np.sin(TAU * 12 * t)
    y = clicks * 0.5 * flutter + hum + fan
    st = widen(pan(y, 0), 0.3)
    st = loopify(st, 1.0)
    return rms_norm_lufs_approx(st, -30)


def wind_loop(seed, dur=32.0, character="desert"):
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    gust = 0.55 + 0.45 * np.convolve(r.standard_normal(n // 4800 + 3), np.ones(3) / 3, "same")
    gust = np.interp(t, np.linspace(0, dur, len(gust)), gust)
    gust = np.clip(gust, 0.15, 1.3)
    chans = []
    for ch in range(2):
        x = pink(n, r)

        def g(tt, f, ch=ch):
            k = np.interp(tt, t, gust)
            fc = 250 + 900 * k if character == "desert" else 180 + 500 * k
            whistle = 0.25 * band_gain(fc * 3.1, f, 0.08) * k ** 2 if character == "desert" else 0
            return band_gain(fc, f, 1.1) * (0.3 + k) + whistle
        chans.append(stft_shape(x, g, nfft=4096, hop=1024))
    st = np.stack(chans)
    st = loopify(st, 3.0)
    return rms_norm_lufs_approx(st, -30)


def river_loop(seed, dur=32.0):
    r = rng(seed)
    n = int(dur * SR)
    chans = []
    for ch in range(2):
        base = bandpass(brown(n, r), 80, 900) * 0.6 + bandpass(pink(n, r), 600, 5000) * 0.25
        # bubbles: short sine chirps (Minnaert resonances) rising in pitch
        bub = np.zeros(n)
        tt = 0.0
        while tt < dur:
            tt += r.exponential(1 / 35)
            i = int(tt * SR)
            if i >= n - 3000:
                break
            f0 = r.uniform(400, 2200)
            L = int(r.uniform(0.006, 0.03) * SR)
            tl = np.arange(L) / SR
            ch_ = np.sin(TAU * np.cumsum(f0 * (1 + 2.5 * tl / tl[-1])) / SR) * np.exp(-tl / (tl[-1] / 3))
            bub[i:i + L] += ch_ * np.exp(r.normal(-1, 0.6))
        chans.append(base + bub * 0.18)
    st = loopify(np.stack(chans), 3.0)
    return rms_norm_lufs_approx(st, -30)


def night_loop(seed, dur=30.0):
    """Night ambience: crickets (pulsed 4–5 kHz chirps) over a soft air bed."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    bed = [bandpass(pink(n, r), 100, 1500) * 0.08 for _ in range(2)]
    st = np.stack(bed)
    for c in range(5):
        f = r.uniform(4100, 5200)
        rate = r.uniform(2.2, 3.8)       # chirps per second
        pulses = r.integers(3, 6)        # pulses per chirp
        p = r.uniform(-0.8, 0.8)
        gate = np.zeros(n)
        tt = r.uniform(0, 1)
        while tt < dur - 0.2:
            for k in range(pulses):
                a = int((tt + k * 0.018) * SR)
                L = int(0.011 * SR)
                if a + L < n:
                    gate[a:a + L] = np.maximum(gate[a:a + L], np.hanning(L))
            tt += 1 / rate + r.normal(0, 0.02)
        y = np.sin(TAU * f * t) * gate * r.uniform(0.04, 0.1)
        st += pan(y, p)
    st = loopify(st, 2.0)
    return rms_norm_lufs_approx(st, -32)


def tension_drone(seed, dur=20.0):
    """Low dark drone for sustained tension under VO (instrumental bed, no melody)."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    y = np.zeros(n)
    for f, a in [(36.7, 0.5), (36.7 * 1.5, 0.25), (73.4, 0.3), (73.4 * 1.007, 0.25), (110.0 * 1.003, 0.12)]:
        y += a * np.sin(TAU * f * t + r.uniform(0, TAU))
    air = bandpass(pink(n, r), 300, 1800) * 0.05 * (1 + 0.5 * np.sin(TAU * 0.07 * t))
    y = soft_clip(y * 0.6, 1.2) + air
    st = widen(pan(y, 0), 0.4)
    st = reverb(st, make_ir(seed + 1, rt60=3.0, predelay=0.03, bright=2500, dark=400), wet=0.35)[:, :n]
    st = loopify(st, 3.0)
    return rms_norm_lufs_approx(st, -24)


def heartbeat(seed, bpm=62, beats=8):
    r = rng(seed)
    per = 60 / bpm
    n = int(per * beats * SR + 0.5 * SR)
    y = np.zeros(n)
    for b in range(beats):
        for off, g in [(0.0, 1.0), (0.28, 0.65)]:
            i = int((b * per + off) * SR)
            L = int(0.18 * SR)
            tl = np.arange(L) / SR
            th = np.sin(TAU * (50 + 30 * np.exp(-tl / 0.02)) * tl) * np.exp(-tl / 0.05) * g
            y[i:i + L] += th[: min(L, n - i)]
    y = lowpass(y, 180, 2)
    st = reverb(pan(y, 0), make_ir(seed + 2, rt60=0.6), wet=0.15)[:, :n]
    return fade(peak_norm(st, -3), 0.001, 0.2)


def bell_toll(seed, f0=110.0, dur=7.0):
    """Large bronze bell (minor-third partial series), distant."""
    r = rng(seed)
    n = int(dur * SR)
    t = t_axis(dur)
    parts = [(0.5, 0.6, 4.5), (1.0, 1.0, 3.5), (1.2, 0.7, 3.0), (1.5, 0.5, 2.4), (2.0, 0.45, 2.0), (2.5, 0.3, 1.4), (2.67, 0.25, 1.2), (3.0, 0.2, 1.0), (4.0, 0.12, 0.7)]
    y = np.zeros(n)
    for ratio, a, d in parts:
        f = f0 * ratio * (1 + r.normal(0, 0.002))
        y += a * np.sin(TAU * f * t + r.uniform(0, TAU)) * np.exp(-t / d) * (1 + 0.04 * np.sin(TAU * r.uniform(0.5, 2) * t))
    strike = bandpass(white(n, r), 800, 5000) * exp_decay(n, 0.006) * 0.4
    y = y + strike
    st = reverb(pan(y, 0), make_ir(seed + 3, rt60=3.5, predelay=0.04, bright=3500, dark=700), wet=0.45)[:, :n]
    return fade(peak_norm(st, -3), 0.0005, 0.8)


# ───────────────────────── catalogue ─────────────────────────
PACK = [
    # name, fn, category, use
    ("whoosh_air_01", lambda: whoosh(101), "whoosh", "motivated cut / text-in; start 15 ms before the cut"),
    ("whoosh_air_02", lambda: whoosh(102, dur=0.42, f_hi=3200), "whoosh", "lighter variant"),
    ("whoosh_air_03", lambda: whoosh(103, dur=0.5, f_lo=220, f_hi=2200, pan_sweep=-0.7), "whoosh", "right→left variant (RTL)"),
    ("whoosh_deep_01", lambda: whoosh_deep(111), "whoosh", "WhipPan / map wipe / CloudPass"),
    ("whoosh_deep_02", lambda: whoosh_deep(112, dur=0.45), "whoosh", "WhipPan variant"),
    ("riser_1s", lambda: riser(201, 1.0), "riser", "short build into a stamp/reveal"),
    ("riser_2s", lambda: riser(202, 2.0), "riser", "build into reveal (ends at peak → hit)"),
    ("riser_3s", lambda: riser(203, 3.0), "riser", "long build into chapter climax"),
    ("reverse_swell_1s", lambda: reverse_swell(211, 1.1), "riser", "suck-in right before a reveal (after the 0.5–1 s silence)"),
    ("impact_soft_low", lambda: impact(301), "impact", "reveal hit / key year"),
    ("impact_soft_bright", lambda: impact(302, f0=70, f1=40, bright=0.9, dur=2.2), "impact", "title/chapter hit"),
    ("impact_distant_boom", lambda: impact(303, f0=45, f1=28, bright=0.2, dur=3.5), "impact", "siege/cannon far away, war chapters"),
    ("stamp_hit_01", lambda: stamp_hit(401), "stamp", "StampHit: decree/verdict/date"),
    ("stamp_hit_02", lambda: stamp_hit(402), "stamp", "variant"),
    ("stamp_hit_03", lambda: stamp_hit(403), "stamp", "variant"),
    ("paper_rustle_short", lambda: paper_rustle(501, 0.9), "paper", "archive insert enters"),
    ("paper_rustle_long", lambda: paper_rustle(502, 2.2, 0.8), "paper", "documents handled"),
    ("paper_tear_01", lambda: paper_tear(511), "paper", "TornWipe / torn insert"),
    ("paper_tear_02", lambda: paper_tear(512, 0.6), "paper", "short tear"),
    ("page_flip_01", lambda: page_flip(521), "paper", "PageFlip transition"),
    ("page_flip_02", lambda: page_flip(522, 0.5), "paper", "variant"),
    ("typewriter_short", lambda: typewriter(601, 1.6, 10), "typewriter", "TypewriterText (short date)"),
    ("typewriter_line_bell", lambda: typewriter(602, 3.2, 9, bell=True, ret=True), "typewriter", "full line + bell + return"),
    ("typewriter_long", lambda: typewriter(603, 6.0, 8.5), "typewriter", "longer quote typing"),
    ("carriage_return_bell", lambda: fade(peak_norm(reverb(pan(carriage_return(611, True), 0), make_ir(612, rt60=0.5), wet=0.14)[:, : int(1.6 * SR)], -3), 0.001, 0.05), "typewriter", "end of a typed line"),
    ("quill_scratch_01", lambda: quill_scratch(701, 2.5), "ink", "HandNote / manuscript writing"),
    ("quill_scratch_02", lambda: quill_scratch(702, 1.2), "ink", "short note"),
    ("heartbeat_62bpm", lambda: heartbeat(801), "tension", "suspense before a decision (sparingly)"),
    ("bell_toll_low", lambda: bell_toll(811), "tonal", "city/church/fortress bell, end of an era"),
    ("amb_projector_loop", lambda: projector_loop(901), "ambience", "archive sections bed (−40…−44 LUFS in mix)"),
    ("amb_wind_desert_loop", lambda: wind_loop(911, character="desert"), "ambience", "desert/steppe/open plains"),
    ("amb_wind_mountain_loop", lambda: wind_loop(912, character="mountain"), "ambience", "mountain fortress, cold"),
    ("amb_river_loop", lambda: river_loop(921), "ambience", "Tigris/Nile banks, gardens"),
    ("amb_night_crickets_loop", lambda: night_loop(931), "ambience", "night camp, palace gardens"),
    ("drone_tension_low", lambda: tension_drone(941), "drone", "sustained tension bed (instrumental, no melody)"),
]


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        sys.exit(0)
    if "--list" in sys.argv:
        for name, _, cat, use in PACK:
            print(f"{name:28s} {cat:11s} {use}")
        return
    out = sys.argv[1]
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    os.makedirs(out, exist_ok=True)
    rows = []
    for name, fn, cat, use in PACK:
        if only and name not in only:
            continue
        x = fn()
        if x.ndim == 1:
            x = np.stack([x, x])
        x = dc_block(x, loop=cat in ("ambience", "drone"))
        path = os.path.join(out, name + ".wav")
        write_wav(path, x)
        peak = 20 * np.log10(np.max(np.abs(x)) + 1e-12)
        rows.append({"file": name + ".wav", "category": cat, "duration_s": round(x.shape[1] / SR, 3),
                     "peak_dbfs": round(peak, 1), "use": use, "format": "48kHz/24-bit/stereo",
                     "license": "Original procedural work (Riwaq) — no third-party material",
                     "generator": f"scripts/sfx_forge.py::{name}"})
        print(f"✔ {name:28s} {rows[-1]['duration_s']:6.2f}s  peak {peak:5.1f} dBFS", flush=True)
    with open(os.path.join(out, "sfx_pack_v2.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
