"""doclib.py — shared helpers for the Riwaq documentary scripts.

Only depends on numpy + an ffmpeg binary that has ebur128/silencedetect/scdet.
Set FFMPEG=/path/to/ffmpeg (e.g. imageio-ffmpeg's binary) if `ffmpeg` is not on PATH.
"""
import os
import re
import subprocess

import numpy as np

FF = os.environ.get("FFMPEG", "ffmpeg")


def run(args, text=True):
    return subprocess.run([FF, "-hide_banner", *args], capture_output=True, text=text)


def duration(path):
    err = run(["-i", path]).stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    if not m:
        raise RuntimeError(f"cannot read duration of {path}")
    h, mnt, s = m.groups()
    return int(h) * 3600 + int(mnt) * 60 + float(s)


def decode(path, sr=48000, ch=2, ss=None, t=None):
    """Decode to float32 array shape (n, ch)."""
    args = ["-v", "error"]
    if ss is not None:
        args += ["-ss", str(ss)]
    if t is not None:
        args += ["-t", str(t)]
    args += ["-i", path, "-ac", str(ch), "-ar", str(sr), "-f", "f32le", "-"]
    raw = run(args, text=False).stdout
    a = np.frombuffer(raw, dtype=np.float32)
    return a.reshape(-1, ch).copy()


def write_wav(path, data, sr=48000, bits=24):
    """Write float32 (n,ch) via ffmpeg to PCM wav."""
    ch = data.shape[1]
    codec = {16: "pcm_s16le", 24: "pcm_s24le", 32: "pcm_f32le"}[bits]
    p = subprocess.run(
        [FF, "-hide_banner", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", str(ch), "-i", "-",
         "-c:a", codec, path],
        input=np.ascontiguousarray(data, dtype=np.float32).tobytes(),
        capture_output=True,
    )
    if p.returncode:
        raise RuntimeError(p.stderr.decode()[-500:])


def loudness(path_or_none=None, data=None, sr=48000):
    """Integrated LUFS, LRA, true peak (dBTP) via ebur128. Pass a file or float data."""
    if data is not None:
        tmp = "/tmp/_doclib_ln.wav"
        write_wav(tmp, data, sr, 32)
        path_or_none = tmp
    err = run(["-nostats", "-i", path_or_none, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
    s = err[err.rfind("Summary:"):]

    def g(label):
        m = re.search(label + r":\s+(-?[\d.]+|-inf)", s)
        return None if not m or m.group(1) == "-inf" else float(m.group(1))

    return {"I": g("I"), "LRA": g("LRA"), "TP": g("Peak")}


def short_term(path):
    """Short-term (3 s) loudness every 0.1 s → list of (t, S)."""
    err = run(["-nostats", "-v", "verbose", "-i", path, "-af", "ebur128=framelog=verbose", "-f", "null", "-"]).stderr
    out = []
    for m in re.finditer(r"t:\s*([\d.]+)\s+TARGET.*?S:\s*(-?[\d.]+)", err):
        out.append((float(m.group(1)), float(m.group(2))))
    return out


def silences(path, noise_db=-35, min_dur=0.25):
    """[(start, end)] of silences via silencedetect."""
    err = run(["-nostats", "-i", path, "-af", f"silencedetect=noise={noise_db}dB:d={min_dur}", "-f", "null", "-"]).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    if len(ends) < len(starts):
        ends.append(duration(path))
    merged = []
    for s, e in zip(starts, ends):  # silencedetect can split one pause in two
        s = max(0.0, s)
        if merged and s - merged[-1][1] < 0.08:
            merged[-1] = (merged[-1][0], max(e, merged[-1][1]))
        else:
            merged.append((s, e))
    return merged


def scene_cuts(path, threshold=8.0):
    """Scene-cut times via scdet (score 0-100)."""
    err = run(["-nostats", "-i", path, "-vf", f"scdet=threshold={threshold}", "-an", "-f", "null", "-"]).stderr
    return [float(x) for x in re.findall(r"lavfi\.scd\.time:\s*([\d.]+)", err)]


def db(x):
    return 10 ** (x / 20.0)


def fmt_ts(t, srt=True):
    h = int(t // 3600)
    m = int(t % 3600 // 60)
    s = t % 60
    if srt:
        return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)) % 1000:03d}"
    return f"{h:02d}:{m:02d}:{s:06.3f}"
