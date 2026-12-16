#!/usr/bin/env python3
"""E3 v4.2 1080p: split the muxed master into upload-sized parts (stream copy, cut on video keyframes) and prove that
the merge kit rebuilds the master losslessly.

Usage: split_parts.py <master.mp4> <master_audio.m4a> <out_dir> [limit_bytes=95000000]

- Cut points are chosen from the master's own packet sizes (framecrc), at the last keyframe before a part would
  pass `limit_bytes` (minus 1.5 % container headroom).
- Parts are VIDEO ONLY; the audio is delivered whole as the master m4a. Parts that carry AAC make the concat demuxer
  shift the video by the AAC priming (1024 samples = 21.3 ms; E2 needed -itsoffset to undo that). Without audio in the
  parts there is nothing to undo. `-auto_convert 0` stops concat from re-inserting SPS/PPS into keyframes (+44 bytes).
- The merge kit (merge_kit_1080p/) joins the parts and adds the m4a: exactly the original mux. This script runs exactly that merge and compares
  stream MD5s (video and audio, packet data) and the duration with the master.
"""
import os, re, subprocess, sys

FF = os.environ.get("FFMPEG", "/tmp/ffmpeg")
master, audio, out = sys.argv[1], sys.argv[2], sys.argv[3]
LIMIT = int(sys.argv[4]) if len(sys.argv) > 4 else 95_000_000
BUDGET = LIMIT * 0.985
AUDIO_BPS = 0.0                                      # parts are video only
os.makedirs(out, exist_ok=True)


def run(args, **kw):
    return subprocess.run([FF, "-v", "error", *args], check=True, capture_output=True, text=True, **kw).stdout


crc = run(["-i", master, "-map", "0:v", "-c", "copy", "-f", "framecrc", "-"])
tb = 90000
m = re.search(r"#tb 0: 1/(\d+)", crc)
if m:
    tb = int(m.group(1))
pk = []  # (pts_seconds, size, keyframe)
for line in crc.splitlines():
    if line.startswith("#"):
        continue
    f = [x.strip() for x in line.split(",")]
    key = len(f) < 7 or f[6] in ("F=0x1",)
    pk.append((int(f[2]) / tb, int(f[4]), key))
pk.sort()
cuts, acc, last_key = [], 0.0, None
t_prev = 0.0
for t, size, key in pk:
    if key and t > 0:
        last_key = t
    acc += size + AUDIO_BPS * max(0.0, t - t_prev)
    t_prev = t
    if acc > BUDGET and last_key and (not cuts or last_key > cuts[-1]):
        cuts.append(last_key)
        # restart the count from the cut point
        acc = sum(s for tt, s, _ in pk if last_key <= tt <= t) + AUDIO_BPS * (t - last_key)
print("cut points (s):", [round(c, 3) for c in cuts])

pattern = os.path.join(out, "E3_v4.2_1080p_part%02d.mp4")
args = ["-y", "-i", master, "-map", "0:v", "-c", "copy", "-f", "segment", "-reset_timestamps", "1",
        "-segment_format_options", "movflags=+faststart"]
if cuts:
    args += ["-segment_times", ",".join(f"{c - 0.001:.6f}" for c in cuts)]  # just before the keyframe: a rounded-up time would skip to the next one
run(args + [pattern])
parts = sorted(p for p in os.listdir(out) if re.fullmatch(r"E3_v4\.2_1080p_part\d\d\.mp4", p))
for p in parts:
    s = os.path.getsize(os.path.join(out, p))
    print(f"{p}: {s:,} bytes{'  > LIMIT!' if s > LIMIT else ''}")
assert all(os.path.getsize(os.path.join(out, p)) <= LIMIT for p in parts), "a part is over the limit"

# merge exactly as the kit does, then compare with the master
lst = os.path.join(out, "parts_list.txt")
open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
merged = os.path.join(out, "_merge_test.mp4")
run(["-y", "-f", "concat", "-safe", "0", "-auto_convert", "0", "-i", lst, "-i", audio, "-map", "0:v", "-map", "1:a", "-c", "copy",
     "-movflags", "+faststart", merged])
os.remove(lst)


def md5(f, sel):
    return run(["-i", f, "-map", sel, "-c", "copy", "-f", "md5", "-"]).strip()


def dur(f):
    e = subprocess.run([FF, "-i", f], capture_output=True, text=True).stderr
    return re.search(r"Duration: ([\d:.]+)", e).group(1)


def crcs(f):  # every packet of both streams: stream, dts, pts, duration, size, crc
    return [l for l in run(["-i", f, "-map", "0", "-c", "copy", "-f", "framecrc", "-"]).splitlines() if not l.startswith("#")]


res = {"packets_identical (both streams, timestamps + data)": crcs(master) == crcs(merged),
       "video_md5_master": md5(master, "0:v"), "video_md5_merged": md5(merged, "0:v"),
       "audio_md5_master": md5(master, "0:a"), "audio_md5_merged": md5(merged, "0:a"),
       "audio_md5_m4a": md5(audio, "0:a"), "dur_master": dur(master), "dur_merged": dur(merged),
       "merged_bytes": os.path.getsize(merged), "parts": len(parts)}
for k, v in res.items():
    print(f"{k}: {v}")
ok = (res["packets_identical (both streams, timestamps + data)"] and res["video_md5_master"] == res["video_md5_merged"] and res["audio_md5_master"] == res["audio_md5_merged"]
      == res["audio_md5_m4a"] and res["dur_master"] == res["dur_merged"])
print("MERGE TEST:", "PASS (video + audio identical to the master)" if ok else "FAIL")
sys.exit(0 if ok else 1)
