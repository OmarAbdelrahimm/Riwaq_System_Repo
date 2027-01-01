#!/usr/bin/env python3
"""E4 v2.2 full VO assembly (voice-03). Concatenation + exact silences only: no music, SFX, EQ, compression, speed change.
c00 = owner-approved opening sample (lines 1-8), reused unchanged. Gaps: ⏸ = 0.8 s, section gap = 0.8 s."""
import subprocess, json, os
FF = os.environ.get("FFMPEG", "/tmp/ffmpeg")
P, G = 0.8, 0.8
seq = [("c00_L01-08_SAMPLE", P),   # ⏸ before line 9 (intro)
       ("c01_L09-10", G), ("c02_L11-14", G), ("c03_L15-21", P),  # ⏸ line 22
       ("c04_L22-25", G), ("c05_L26-29", G), ("c06_L30-36", G), ("c07_L37-40", G),
       ("c08_L41-46", G + P),       # section gap + ⏸ line 47
       ("c09_L47-55", 0.0)]
args, filt, n = [FF, "-nostdin", "-y", "-hide_banner", "-loglevel", "error"], [], 0
for name, gap in seq:
    args += ["-i", f"stems/E4_VO_{name}.mp3"]; filt.append(f"[{n}:a]aresample=44100,aformat=channel_layouts=mono[a{n}]"); n += 1
lab = []
for i, (name, gap) in enumerate(seq):
    lab.append(f"[a{i}]")
    if gap:
        filt.append(f"anullsrc=r=44100:cl=mono,atrim=duration={gap}[s{i}]"); lab.append(f"[s{i}]")
filt.append("".join(lab) + f"concat=n={len(lab)}:v=0:a=1[out]")
out = "E4_VO_FULL_v2.2_voice03.mp3"
subprocess.run(args + ["-filter_complex", ";".join(filt), "-map", "[out]", "-c:a", "libmp3lame", "-b:a", "128k", out], check=True)
print(out)
