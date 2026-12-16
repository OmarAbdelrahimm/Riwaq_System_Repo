#!/usr/bin/env python3
"""build_vo.py — E3 «ماذا تقول الأشرطة؟» VO assembly (reproducible).

Inputs : public/projects/THE_OBEDIENCE_TAPES/vo/E3_VO_0*.mp3  (voice-03, one stem per script section)
         episode/THE_OBEDIENCE_TAPES/SCRIPT_E3_v1.md            (G2-approved script, 2026-12-09)
Outputs: /tmp/e3/E3_VO_MASTER.wav (48 kHz stereo, not in git; rebuild with this script)
         public/projects/THE_OBEDIENCE_TAPES/vo/E3_VO_MASTER.mp3 (review copy, in git)
         episode/THE_OBEDIENCE_TAPES/phase1/{cue_sheet.csv,cue_sheet.json,subtitles_ar.srt,vo_stems_manifest.json}
         episode/THE_OBEDIENCE_TAPES/phase1/SCRIPT_E3_v1_align.md (script normalised for cue_merge)

Steps:
 1. decode every stem to 48 kHz stereo and trim edge silence to 0.12 s;
 2. cue_align each stem against its own section text;
 3. for every ⏸ line, widen the pause before it to PAUSE_S (the brief's 0.5–1 s silence before a reveal);
 4. re-align the padded stems, concatenate them with GAP_S between sections;
 5. cue_merge → episode cue sheet + SRT (harakat stripped in SRT).

Usage: FFMPEG=$(/tmp/venv/bin/python -c 'import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())') /tmp/venv/bin/python episode/THE_OBEDIENCE_TAPES/phase1/build_vo.py
"""
import glob
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
EP = os.path.join(ROOT, "episode", "THE_OBEDIENCE_TAPES")
VO = os.path.join(ROOT, "public", "projects", "THE_OBEDIENCE_TAPES", "vo")
TMP = "/tmp/e3"
FF = os.environ.get("FFMPEG", "/tmp/ffmpeg")
PY = sys.executable
SR = 48000
GAP_S = 0.8       # silence between section stems
PAUSE_S = 0.9     # total pause before a ⏸ line (v1/v2 default; v3 uses SILENCE_PLAN)
EDGE_S = 0.12     # silence kept at each stem edge

# v3 (2026-12-15) DIRECTOR'S SILENCE PLAN — docs/skills/riwaq-documentary/DIRECTOR_PASS.md §3
# pause BEFORE line n: (total seconds, kind). kind drives the mix (phase3/build_mix_plan_E3.py):
#   breath = music dips 6 dB, nothing drops out · beat = music + spot SFX fade out, the room stays
#   held   = designed silence (≤ 2 per film): music, SFX and textures out, only the room-tone floor stays
SILENCE_PLAN = {
    9: (0.6, "breath", "time jump to 2026"),
    10: (0.9, "beat", "title turn «وما سمعاه…»"),
    23: (0.6, "breath", "the rigged lottery"),
    31: (1.0, "beat", "26 of 40 — the famous number"),
    41: (0.6, "breath", "Murata's result"),
    49: (0.8, "beat", "step ④ never skipped"),
    50: (1.4, "held", "THE finding: not one obedient participant followed the full procedure"),
    51: (0.6, "breath", "let «ولا واحد» land before ٪٤٨"),
    60: (0.9, "beat", "the baseline tapes are missing"),
    66: (0.6, "breath", "into the Sassen quote"),
    67: (1.5, "held", "after the Sassen quote — let it sit"),
    69: (0.8, "beat", "«رجلان، وشريطان»"),
    78: (1.0, "beat", "after the viewer question"),
    79: (0.7, "breath", "the last line"),
}
# v3: re-recorded lines spliced into their stem (voice-03). ORIG_TEXT = the words actually spoken in the v1 stem,
# used only for the first alignment pass that locates the old take.
FIX = os.path.join(ROOT, "public", "projects", "THE_OBEDIENCE_TAPES", "vo", "fix")
# v4.1 (2026-12-16): L52/L74 re-recorded calmer (v4 takes measured 8.8/8.2 c/s vs 6.5–7.7 for their neighbours; the new
# takes 6.8/7.6), L55 re-voiced «أكثر من ستين» → «ما لا يقلّ عن ستين» (S03 wording). v4 takes stay in fix/ for an A/B swap.
REPLACE = {30: os.path.join(FIX, "E3_VO_L30_v2.mp3"),
           52: os.path.join(FIX, "E3_VO_L52_v41_takeB.mp3"),
           55: os.path.join(FIX, "E3_VO_L55_v41_takeA.mp3"),
           74: os.path.join(FIX, "E3_VO_L74_v41_takeB.mp3")}
ORIG_TEXT = {30: "قبل التجربة، سأل ميلغرام أطباءَ نفسيين: كم شخصًا سيصل إلى النهاية؟ توقعوا أن يتوقف أغلبُهم عند مئةٍ وخمسين… وأن يصل إلى المفتاح الأخير واحدٌ من كل ألف.",
             52: "وأكثرُ المخالفات إزعاجًا لم تكن نسيانًا. كان المعلّم يقرأ السؤالَ التالي… والمتعلّم ما زال يصرخ.",
             55: "وحين صمت المتعلّم تمامًا، لم تعُد الأمور إلى نصابها. في كل دورةٍ بعد الصمت، كان أكثرُ من ستين بالمئة ممن أكملوا يُسقطون خطوةً أو أكثر.",
             74: "لم تكن طاعةً واعية لعالِمٍ محترم. كانت شيئًا أصغر وأخطر: انتباهٌ يتآكل. خطوةٌ تسقط، ثم أخرى… والسلطة تسكت."}
SPLICE_FADE_S = 0.008  # v4: equal-power micro-fades at every splice edge (no clicks at the joins)

LINE = re.compile(r"^(\d+)\.\s+(.*)$")
HARAKAT = re.compile(r"[\u064B-\u0652\u0670]")


def norm(s):
    return re.sub(r"[^\w]+", "", HARAKAT.sub("", s))


def parse_script():
    secs, cur = [], None
    for line in open(os.path.join(EP, "SCRIPT_E3_v1.md"), encoding="utf-8"):
        line = line.rstrip("\n")
        if line.startswith("## "):
            cur = {"title": line[3:].strip(), "lines": []}
            secs.append(cur)
            continue
        m = LINE.match(line)
        if cur is None or not m:
            continue
        body = m.group(2)
        if "~~" in body or "[CUT" in body:
            continue
        pause = "⏸" in body
        tag = re.search(r"`\[([^\]]+)\]`", body)
        text = re.sub(r"`[^`]*`|\{[^}]*\}|⏸|\*\*", "", body).strip()
        cur["lines"].append({"n": int(m.group(1)), "tag": tag.group(1) if tag else "NARRATIVE", "text": text, "pause": pause})
    return [s for s in secs if s["lines"]]


PART_GAP_S = 0.45  # breath between the a/b parts of one section (TTS per-call limit)


def join_parts(files):
    """E3_VO_02a_x.mp3 + E3_VO_02b_x.mp3 -> /tmp/e3/E3_VO_02_x.mp3 (sections > 1500 chars were voiced in two calls)."""
    os.makedirs(TMP, exist_ok=True)
    groups = {}
    for f in files:
        m = re.match(r"E3_VO_(\d\d)([ab]?)_(.+)\.mp3$", os.path.basename(f))
        groups.setdefault((m.group(1), m.group(3)), []).append(f)
    out = []
    for (num, name), fs in sorted(groups.items()):
        if len(fs) == 1:
            out.append(fs[0])
            continue
        parts = [decode(f) for f in sorted(fs)]
        gap = np.zeros((int(PART_GAP_S * SR), 2), np.float32)
        x = np.vstack([parts[0]] + [np.vstack([gap, p]) for p in parts[1:]])
        wav = os.path.join(TMP, f"E3_VO_{num}_{name}_joined.wav")
        sf.write(wav, x, SR, subtype="PCM_24")
        dst = os.path.join(TMP, f"E3_VO_{num}_{name}.mp3")
        subprocess.run([FF, "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "256k", dst], check=True)
        out.append(dst)
    return out


def decode(mp3):
    raw = subprocess.run([FF, "-v", "error", "-i", mp3, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
    env = np.abs(x).max(1)
    idx = np.where(env > 10 ** (-48 / 20))[0]
    a = max(0, idx[0] - int(EDGE_S * SR))
    b = min(len(x), idx[-1] + int(EDGE_S * SR))
    return x[a:b]


def align(wav, txt, out):
    os.makedirs(out, exist_ok=True)
    r = subprocess.run([PY, os.path.join(ROOT, "scripts", "cue_align.py"), wav, txt, out],
                       capture_output=True, text=True, env={**os.environ, "FFMPEG": FF})
    if r.returncode:
        raise SystemExit(r.stderr)
    import csv
    return list(csv.DictReader(open(os.path.join(out, "cue_sheet.csv"), encoding="utf-8-sig"))), r.stdout.strip()


def main():
    os.makedirs(TMP, exist_ok=True)
    secs = parse_script()
    stems = join_parts(sorted(glob.glob(os.path.join(VO, "E3_VO_0*.mp3"))))
    assert len(stems) == len(secs), (len(stems), len(secs))

    # script normalised for cue_merge (N. `[TAG]` text)
    with open(os.path.join(EP, "phase1", "SCRIPT_E3_v1_align.md"), "w", encoding="utf-8") as f:
        f.write("<!-- generated by build_vo.py from SCRIPT_E3_v1.md — spoken lines only -->\n")
        for s in secs:
            f.write(f"\n## {s['title']}\n")
            for l in s["lines"]:
                f.write(f"{l['n']}. `[{l['tag']}]` {l['text']}\n")

    manifest, master, t = [], [], 0.0
    for i, (mp3, sec) in enumerate(zip(stems, secs)):
        stem = os.path.splitext(os.path.basename(mp3))[0].replace("E3_VO_", "")
        x = decode(mp3)
        txt = os.path.join(TMP, f"{stem}.txt")
        open(txt, "w", encoding="utf-8").write("\n".join(l["text"] for l in sec["lines"]) + "\n")
        wav = os.path.join(TMP, f"{stem}.wav")
        sf.write(wav, x, SR, subtype="PCM_24")
        def first_cue(rows_, text):
            k0 = norm(text)
            return next(j for j, r in enumerate(rows_) if norm(r["text"]) and k0.startswith(norm(r["text"])[:12]))

        # v3: splice re-recorded lines (align against the words the old take actually says)
        reps = [l for l in sec["lines"] if l["n"] in REPLACE]
        if reps:
            open(txt, "w", encoding="utf-8").write("\n".join(ORIG_TEXT.get(l["n"], l["text"]) for l in sec["lines"]) + "\n")
            rows, _ = align(wav, txt, os.path.join(TMP, "cue_orig", stem))
            for l in sorted(reps, key=lambda l: -l["n"]):
                idx = [k for k, ll in enumerate(sec["lines"]) if ll["n"] == l["n"]][0]
                j = first_cue(rows, ORIG_TEXT.get(l["n"], l["text"]))
                if idx + 1 < len(sec["lines"]):
                    k = first_cue(rows, sec["lines"][idx + 1]["text"])
                    a_s, b_s = float(rows[j]["start"]), float(rows[k - 1]["end"])
                else:
                    a_s, b_s = float(rows[j]["start"]), len(x) / SR
                old = x[int(a_s * SR):int(b_s * SR)]
                new = decode(REPLACE[l["n"]])
                new = new[int(EDGE_S * SR * 0.5):len(new) - int(EDGE_S * SR * 0.5)]  # keep the old take's own air
                rms = lambda y: float(np.sqrt(np.mean(y[np.abs(y).max(1) > 0.02] ** 2)) + 1e-9)
                new = (new * (rms(old) / rms(new))).astype(np.float32)
                fn = int(SPLICE_FADE_S * SR)
                head, tail = x[:int(a_s * SR)].copy(), x[int(b_s * SR):].copy()
                ramp = np.sin(np.linspace(0, np.pi / 2, fn))[:, None].astype(np.float32)
                head[-fn:] *= ramp[::-1]; tail[:fn] *= ramp
                new[:fn] *= ramp; new[-fn:] *= ramp[::-1]
                x = np.vstack([head, new, tail])
                print(f"  spliced L{l['n']}: old {b_s - a_s:.2f}s → new {len(new) / SR:.2f}s")
            open(txt, "w", encoding="utf-8").write("\n".join(l["text"] for l in sec["lines"]) + "\n")
            sf.write(wav, x, SR, subtype="PCM_24")
        rows, _ = align(wav, txt, os.path.join(TMP, "cue0", stem))

        # widen pauses before planned lines (skip the first line of a stem: the section gap covers it)
        inserts = []
        for l in sec["lines"][1:]:
            if l["n"] in SILENCE_PLAN:
                target = SILENCE_PLAN[l["n"]][0]
            elif l["pause"] and not SILENCE_PLAN:
                target = PAUSE_S
            else:
                continue
            j = first_cue(rows, l["text"])
            prev_end, start = float(rows[j - 1]["end"]), float(rows[j]["start"])
            pad = max(0.0, target - (start - prev_end))
            inserts.append(((prev_end + start) / 2, pad, l["n"]))
        for at, pad, n in sorted(inserts, reverse=True):
            p = int(at * SR)
            x = np.vstack([x[:p], np.zeros((int(pad * SR), 2), np.float32), x[p:]])
        sf.write(wav, x, SR, subtype="PCM_24")
        rows, log = align(wav, txt, os.path.join(TMP, "cue", stem))
        conf = {}
        for r in rows:
            conf[r["confidence"]] = conf.get(r["confidence"], 0) + 1

        if i:
            master.append(np.zeros((int(GAP_S * SR), 2), np.float32))
            t += GAP_S
        manifest.append({"stem": stem, "offset": round(t, 3), "end": round(t + len(x) / SR, 3), "tempo": 1.0,
                         "cue_dir": os.path.join(TMP, "cue", stem), "lines": [sec["lines"][0]["n"], sec["lines"][-1]["n"]],
                         "pauses_added": [{"line": n, "pad_s": round(pad, 3)} for _, pad, n in sorted(inserts)],
                         "confidence": conf})
        master.append(x)
        t += len(x) / SR
        print(f"{stem:12s} {len(x)/SR:6.1f}s  cues={len(rows)} {conf}  pauses={[(n, round(p, 2)) for _, p, n in inserts]}")

    m = np.vstack(master)
    sf.write(os.path.join(TMP, "E3_VO_MASTER.wav"), m, SR, subtype="PCM_24")
    subprocess.run([FF, "-v", "error", "-y", "-i", os.path.join(TMP, "E3_VO_MASTER.wav"), "-c:a", "libmp3lame", "-b:a", "192k",
                    os.path.join(VO, "E3_VO_MASTER.mp3")], check=True)
    mf = os.path.join(EP, "phase1", "vo_stems_manifest.json")
    json.dump(manifest, open(mf, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    r = subprocess.run([PY, os.path.join(ROOT, "scripts", "cue_merge.py"), os.path.join(EP, "phase1", "SCRIPT_E3_v1_align.md"),
                        mf, os.path.join(EP, "phase1"), "--strip-harakat-srt"], capture_output=True, text=True)
    print(r.stdout.strip(), r.stderr.strip()[-500:])
    print(f"MASTER {len(m)/SR:.2f}s = {int(len(m)/SR//60)}:{len(m)/SR%60:05.2f}")
    # v3: silence plan on the master timeline (the mix reads it: phase3/build_mix_plan_E3.py)
    cues = json.load(open(os.path.join(EP, "phase1", "cue_sheet.json"), encoding="utf-8"))
    first = {}
    for c in cues:
        first.setdefault(c["script_line"], c)
    prev_end = {}
    for c in cues:
        prev_end[c["script_line"]] = c["end"]
    out = []
    for n, (dur, kind, why) in sorted(SILENCE_PLAN.items()):
        if n not in first:
            continue
        lines_before = [k for k in prev_end if k < n]
        gap_start = prev_end[max(lines_before)] if lines_before else 0.0
        out.append({"line": n, "kind": kind, "why": why, "gap_start": round(gap_start, 3), "at": round(first[n]["start"], 3),
                    "dur": round(first[n]["start"] - gap_start, 3)})
    json.dump({"vo_end": round(len(m) / SR, 3), "silences": out}, open(os.path.join(EP, "phase1", "silence_plan.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print("silences:", [(o["line"], o["kind"], o["dur"]) for o in out])


if __name__ == "__main__":
    main()
