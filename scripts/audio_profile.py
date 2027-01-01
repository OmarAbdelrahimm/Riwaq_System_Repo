#!/usr/bin/env python3
"""audio_profile.py — Riwaq music/SFX library profiler.

Measures every audio file in a folder and writes a catalog (CSV + JSON) the
editor can use to pick a chapter bed by mood/BPM instead of by ear only.

Per file:
  duration_s, integrated LUFS, LRA, true peak (ffmpeg ebur128, peak=true),
  BPM estimate (spectral-flux onset envelope + autocorrelation, 2 candidates),
  spectral centroid (brightness), 2–4 kHz share (voice-clash band),
  vibrato score (4.5–7.5 Hz pitch oscillation of the dominant 200–1500 Hz partial
  → flags sung/operatic voice; heuristic — ALWAYS confirm by ear),
  energy curve (short-term loudness every 5 s) → best intro / climax windows,
  suggested category: sfx | reflective(60–80) | narrative(90–110) | tension(120–140)

Usage:
  FFMPEG=/tmp/ffmpeg python scripts/audio_profile.py <folder> <out_prefix>
  -> <out_prefix>.csv, <out_prefix>.json
  Files larger than MAX_MB (env, default 60) are skipped — keeps RAM < 2 GB
  (a 9-min 24-bit VO master OOM-killed the run on a 4 GB box).

Heuristics are labelled as such. Licensing is NOT inferred: column
license_status is always NOT_VERIFIED until a license link is logged.
"""
import json, os, re, subprocess, sys, csv
import numpy as np

FF = os.environ.get("FFMPEG", "ffmpeg")
SR = 22050
EXT = (".mp3", ".wav", ".flac", ".m4a", ".aac", ".ogg", ".opus", ".aiff")


def decode(path):
    cmd = [FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def loudness(path):
    cmd = [FF, "-hide_banner", "-nostats", "-v", "verbose", "-i", path, "-af",
           "ebur128=peak=true:framelog=verbose", "-f", "null", "-"]
    err = subprocess.run(cmd, capture_output=True, text=True).stderr
    summ = err[err.rfind("Summary:"):]
    def grab(label):
        m = re.search(label + r":\s+(-?[\d.]+|-inf)", summ)
        return float(m.group(1)) if m and m.group(1) != "-inf" else None
    st = [float(x) for x in re.findall(r"S:\s*(-?[\d.]+)", err[: err.rfind("Summary:")])]
    return grab("I"), grab("LRA"), grab("Peak"), st  # st sampled every 0.1 s


def stft_mag(x, n=2048, hop=512):
    if len(x) < n:
        x = np.pad(x, (0, n - len(x)))
    frames = 1 + (len(x) - n) // hop
    idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
    win = np.hanning(n).astype(np.float32)
    return np.abs(np.fft.rfft(x[idx] * win, axis=1)), hop


def bpm_estimate(S, hop):
    flux = np.maximum(0, np.diff(np.log1p(S), axis=0)).sum(axis=1)
    flux = flux - np.convolve(flux, np.ones(16) / 16, mode="same")
    flux = np.maximum(flux, 0)
    if flux.std() == 0:
        return None, None, 0.0
    flux = (flux - flux.mean()) / flux.std()
    fps = SR / hop
    ac = np.correlate(flux, flux, mode="full")[len(flux) - 1:]
    lo, hi = int(fps * 60 / 180), int(fps * 60 / 55)
    seg = ac[lo:hi]
    if len(seg) < 3:
        return None, None, 0.0
    lags = np.arange(lo, hi)
    bpms = 60 * fps / lags
    w = np.exp(-0.5 * (np.log2(bpms / 100.0)) ** 2)  # mild prior around 100 BPM
    score = seg * w
    order = np.argsort(score)[::-1]
    b1 = bpms[order[0]]
    b2 = next((bpms[i] for i in order[1:] if abs(np.log2(bpms[i] / b1)) > 0.25), None)
    strength = float(seg[order[0]] / (ac[0] + 1e-9))  # beat clarity 0..1
    return round(float(b1), 1), (round(float(b2), 1) if b2 else None), round(strength, 3)


def spectral(S):
    freqs = np.fft.rfftfreq(2048, 1 / SR)
    p = S ** 2
    tot = p.sum(axis=1) + 1e-12
    centroid = float(np.median((p * freqs).sum(axis=1) / tot))
    band = (freqs >= 2000) & (freqs <= 4000)
    share24 = float(p[:, band].sum() / p.sum())
    return centroid, share24, freqs


def vibrato_score(x):
    """Share of steady 1-s windows whose dominant 200-1500 Hz pitch oscillates at
    4.5-7.5 Hz with >15 cents std — the signature of a *sung* (operatic/lied)
    voice. Validated on the user's library 2026-12: lieder 0.64-1.00, pure
    instrumentals 0.00-0.10. Heuristic: a vibrato violin/cello can also trigger it,
    so >=0.3 means CHECK_BY_EAR / treat as vocal until proven otherwise."""
    n, hop = 4096, 256
    if len(x) < n * 4:
        return 0.0, 0
    frames = 1 + (len(x) - n) // hop
    idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
    S = np.abs(np.fft.rfft(x[idx] * np.hanning(n).astype(np.float32), axis=1))
    f = np.fft.rfftfreq(n, 1 / SR)
    b = (f >= 200) & (f <= 1500)
    sb = S[:, b]
    pk = f[b][sb.argmax(1)]
    strong = sb.max(1) > np.percentile(sb.max(1), 40)
    cents = 1200 * np.log2(pk / 440.0)
    fps = SR / hop
    W = int(fps)
    hits = tot = 0
    t = np.arange(W)
    for s0 in range(0, len(cents) - W, W // 2):
        c, m = cents[s0:s0 + W], strong[s0:s0 + W]
        if m.mean() < 0.8 or np.ptp(c) > 300:
            continue
        tot += 1
        c = c - np.polyval(np.polyfit(t, c, 1), t)
        sp = np.abs(np.fft.rfft(c * np.hanning(W))) ** 2
        mf = np.fft.rfftfreq(W, 1 / fps)
        r = sp[(mf >= 4.5) & (mf <= 7.5)].sum() / (sp[(mf >= 1) & (mf <= 15)].sum() + 1e-9)
        if r > 0.5 and c.std() > 15:
            hits += 1
    return round(hits / max(tot, 1), 3), tot


def windows(st, dur):
    """Return (quietest 20 s window start, loudest 20 s window start) from short-term LUFS."""
    if not st or dur < 25:
        return None, None, []
    arr = np.array([max(v, -70) for v in st])[30:]  # S-meter needs 3 s to fill
    step = 10  # 0.1 s frames -> 1 s
    sec = arr[: len(arr) // step * step].reshape(-1, step).mean(axis=1)
    if len(sec) < 21:
        return None, None, []
    roll = np.convolve(sec, np.ones(20) / 20, mode="valid")
    curve = [round(float(v), 1) for v in sec[::5]]
    return int(np.argmin(roll)) + 3, int(np.argmax(roll)) + 3, curve


def categorize(dur, bpm, strength, lufs=None):
    if dur < 20:
        return "sfx"
    if lufs is not None and lufs < -25:
        return "ambience/sfx bed"
    if bpm is None or strength < 0.05:
        return "ambient/reflective (no clear pulse)"
    if bpm < 85:
        return "reflective 60-80"
    if bpm < 115:
        return "narrative 90-110"
    if bpm < 145:
        return "tension 120-140"
    return "fast >145 (check half-time)"


def profile(path):
    x = decode(path)
    dur = len(x) / SR
    I, LRA, TP, st = loudness(path)
    S, hop = stft_mag(x)
    b1, b2, strength = bpm_estimate(S, hop)
    cen, s24, freqs = spectral(S)
    vib, vib_n = vibrato_score(x) if dur >= 20 else (0.0, 0)
    qstart, lstart, curve = windows(st, dur)
    return {
        "file": os.path.basename(path),
        "duration_s": round(dur, 2),
        "lufs_i": I, "lra": LRA, "true_peak_dbtp": TP,
        "bpm": b1, "bpm_alt": b2, "beat_clarity": strength,
        "centroid_hz": round(cen), "share_2_4k": round(s24, 3),
        "vibrato_score": vib, "vibrato_windows": vib_n,
        "vocal_flag": ("LIKELY_SUNG_REJECT_UNDER_VO" if vib >= 0.3 and vib_n >= 5
                       else "CHECK_BY_EAR" if vib >= 0.1 else "instrumental_likely"),
        "quiet20_start_s": qstart, "loud20_start_s": lstart,
        "category": categorize(dur, b1, strength, I),
        "energy_curve_5s": curve,
        "license_status": "NOT_VERIFIED",
    }


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    folder, out = sys.argv[1], sys.argv[2]
    files = sorted(f for f in os.listdir(folder) if f.lower().endswith(EXT))
    max_mb = float(os.environ.get("MAX_MB", "60"))  # skip VO masters / huge WAVs (RAM)
    rows = []
    for f in files:
        if os.path.getsize(os.path.join(folder, f)) > max_mb * 1e6:
            print(f"skip (> {max_mb:.0f} MB, set MAX_MB to include): {f}")
            continue
        try:
            r = profile(os.path.join(folder, f))
        except Exception as e:  # keep going, record the failure
            r = {"file": f, "error": str(e)}
        rows.append(r)
        print(f"{r.get('duration_s','?'):>7}s  {str(r.get('lufs_i')):>6} LUFS  "
              f"bpm {str(r.get('bpm')):>6}/{str(r.get('bpm_alt')):>6}  "
              f"clar {r.get('beat_clarity')}  vib {r.get('vibrato_score')}  "
              f"{r.get('category')}  | {f}")
    with open(out + ".json", "w", encoding="utf-8") as fh:
        json.dump(rows, fh, ensure_ascii=False, indent=1)
    keys = [k for k in rows[0].keys() if k != "energy_curve_5s"] if rows else []
    with open(out + ".csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=keys, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)


if __name__ == "__main__":
    main()
