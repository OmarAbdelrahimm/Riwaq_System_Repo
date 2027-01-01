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

# v4.2 (2026-12-16, owner listening notes 08:51–08:52 and 09:28–09:30). The v3–v4.1 splice ENDS came from cue_align
# (text-duration DP, no ASR) and fell one word short in stem 04_tapes: the old L52 take's last sound («…يصرخ», 40 ms)
# stayed after the new L52, and the old L55 take's «أو أكثر» was repeated after the new L55. Found with Whisper-small
# (word timestamps) + speech/silence maps; L30/L74 audited clean. Fix, in 04_tapes only, with measured cut points:
#  · L52 → L53: the scrap is dropped; L53's first sentence («فكِّرْ فيها: … أن يخرج.», the 08:51 word) is re-recorded
#    in full (voice-03 take D, colon pause widened +0.30 s to the original's rhythm) — owner rule: re-record the whole
#    sentence, never patch a word. «لن يسمعه» onward is the untouched original.
#  · L55 → L56: the old «أو أكثر» is dropped; the freed 1.4 s is shared at L55's own boundaries (before it +0.25 s,
#    its full stop +0.30 s, after it the rest) instead of leaving a 1.64 s hole.
#  · the stem keeps its exact length, so «لن يسمعه», «والمفارقة» and everything after them stay sample-identical.
V42 = True
V42_STEM = "04_tapes"
# Owner decision 2026-12-16 (after the A/B clips): keep the ORIGINAL L53 sentence, cleaned (only the old L52 scrap is
# removed). "takeD" = the re-recorded sentence (clip 1), kept for the record and for an A/B swap.
L53S1_MODE = "original_cleaned"   # or "takeD"
# zeroed window relative to the L52 splice junction (samples; 8 ms fades outside it), = the approved ALT clip exactly
L53S1_CLEAN_REL = (-1449, 6711)
L53S1_TAKE = os.path.join(FIX, "E3_VO_L53s1_v42_takeD.mp3")
L53S1_ORIG = (60.20, 65.70)     # original sentence span (rms reference)
L53S1_COLON_ADD_S = 0.30        # widen «فكِّرْ فيها:» pause 0.20 → ~0.50 s (original: 0.54)
L53S1_GAP_BEFORE_S = 0.56       # «…يحتجّ.» → «فكِّرْ» speech-to-speech (rest goes before «لن يسمعه»)
CUT_BEFORE_LAN = (66.10, 66.26)   # quietest point here = cut into the original before «لن يسمعه» (onset 66.28)
CUT_BEFORE_MUFARAQA = (96.95, 97.30)  # … before «والمفارقة» (onset 97.34); old «أو أكثر» = 96.36–96.90
L55_ADD_BEFORE_S = 0.25         # L54 → L55 gap 0.92 → 1.17
L55_ADD_FULLSTOP_S = 0.30       # «…إلى نصابها.» → «في كل دورةٍ» 0.41 → 0.71

LINE = re.compile(r"^(\d+)\.\s+(.*)$")
HARAKAT = re.compile(r"[\u064B-\u0652\u0670]")


def speech_spans(x, thr_db=-42.0, minsil=0.07):
    """[(a, b)] seconds of speech in x (mono mean, 10 ms RMS frames, gaps < minsil merged)."""
    y = x.mean(1) if x.ndim == 2 else x
    h = SR // 100
    db = np.array([20 * np.log10(np.sqrt(np.mean(y[i:i + h] ** 2)) + 1e-9) for i in range(0, len(y) - h, h)])
    out, st = [], None
    for i, v in enumerate(db > thr_db):
        if v and st is None:
            st = i
        if not v and st is not None:
            out.append([st * h / SR, i * h / SR]); st = None
    if st is not None:
        out.append([st * h / SR, len(y) / SR])
    m = []
    for a, b in out:
        if m and a - m[-1][1] < minsil:
            m[-1][1] = b
        else:
            m.append([a, b])
    return m


def quietest(x, t0, t1, win=0.010):
    """sample index of the quietest 10 ms window centre inside [t0, t1] s."""
    y = x.mean(1) if x.ndim == 2 else x
    w = int(win * SR)
    lo, hi = int(t0 * SR), int(t1 * SR)
    e = [np.mean(y[i:i + w] ** 2) for i in range(lo, hi - w, w // 10)]
    return lo + (w // 10) * int(np.argmin(e)) + w // 2


def fade_edges(y, head=True, tail=True):
    fn = int(SPLICE_FADE_S * SR)
    ramp = np.sin(np.linspace(0, np.pi / 2, fn))[:, None].astype(np.float32)
    y = y.copy()
    if head:
        y[:fn] *= ramp
    if tail:
        y[-fn:] *= ramp[::-1]
    return y


def insert_silence(y, at, sec):
    fn = int(SPLICE_FADE_S * SR)
    ramp = np.sin(np.linspace(0, np.pi / 2, fn))[:, None].astype(np.float32)
    h, t = y[:at].copy(), y[at:].copy()
    h[-fn:] *= ramp[::-1]; t[:fn] *= ramp
    return np.vstack([h, np.zeros((int(round(sec * SR)), 2), np.float32), t])


def assemble_v42(o, takes, cuts, log):
    """04_tapes, v4.2: o = the original decoded stem; takes/cuts = the L52/L55 replacement arrays (exactly as v4.1
    prepared them) and their original-stem cut points. Returns a stem of exactly the v4.1 length."""
    Z = lambda n: np.zeros((max(0, int(n)), 2), np.float32)
    A52, B52 = (int(round(t * SR)) for t in cuts[52])
    A55, B55 = (int(round(t * SR)) for t in cuts[55])
    n52, n55 = takes[52], takes[55]
    c2 = quietest(o, *CUT_BEFORE_LAN)
    c3 = quietest(o, *CUT_BEFORE_MUFARAQA)
    if L53S1_MODE == "original_cleaned":
        mid = o[B52:c2].copy()                      # exactly the v4.1 material between L52 and «لن يسمعه»
        fn = int(SPLICE_FADE_S * SR)
        ramp = np.sin(np.linspace(0, np.pi / 2, fn))[:, None].astype(np.float32)
        head_o = fade_edges(o[:A52].copy(), head=False, tail=True)
        n52c = n52.copy()
        J = len(head_o) + len(n52c)                 # junction, in the joined head+n52+mid frame
        s0, s1 = J + L53S1_CLEAN_REL[0], J + L53S1_CLEAN_REL[1]
        hm = np.vstack([head_o, n52c, mid])
        scrap = hm[J:s1]
        assert 20 * np.log10(np.abs(scrap).max() + 1e-9) > -40, "the scrap must be inside the cleaned window"
        hm[s0 - fn:s0] *= ramp[::-1]; hm[s0:s1] = 0; hm[s1:s1 + fn] *= ramp
        after = speech_spans(hm[s1:s1 + int(0.6 * SR)])
        assert after and after[0][0] > 0.15, "the cleaned window must end in silence before «فكّر»"
        log.append(f"  v4.2 {V42_STEM}: L53 s1 = ORIGINAL, cleaned: old-take scrap zeroed {L53S1_CLEAN_REL[0] / SR:+.3f}…"
                   f"{L53S1_CLEAN_REL[1] / SR:+.3f} s around the L52 junction")
        sp55 = speech_spans(n55)
        fs = next((sp55[i][1], sp55[i + 1][0]) for i in range(len(sp55) - 1) if sp55[i][1] > 4.0 and sp55[i + 1][0] - sp55[i][1] >= 0.3)
        n55w = insert_silence(n55, quietest(n55, fs[0] + 0.02, fs[1] - 0.02), L55_ADD_FULLSTOP_S)
        zd1 = int(round(L55_ADD_BEFORE_S * SR))
        z3 = (c3 - B55) - zd1 - (len(n55w) - len(n55))
        assert z3 >= 0, z3
        rest = fade_edges(o[c2:A55], head=False, tail=True)   # the v4.1 fade into the L55 splice
        last_o = fade_edges(o[c3:], head=True, tail=False)
        x = np.vstack([hm, rest, Z(zd1), n55w, Z(z3), last_o])
        v41_len = len(o) - (B52 - A52) - (B55 - A55) + len(n52) + len(n55)
        assert len(x) == v41_len, (len(x), v41_len)
        log.append(f"  v4.2 {V42_STEM}: L55 +{L55_ADD_BEFORE_S:.2f} before, +{L55_ADD_FULLSTOP_S:.2f} at «نصابها.», "
                   f"{z3 / SR:.2f}s fill after (cut before «والمفارقة» {c3 / SR:.3f}); length unchanged")
        return x
    # L53 sentence 1, re-recorded (L53S1_MODE == "takeD")
    d = decode(L53S1_TAKE)
    d = d[int(EDGE_S * SR * 0.5):len(d) - int(EDGE_S * SR * 0.5)]
    rms = lambda y: float(np.sqrt(np.mean(y[np.abs(y).max(1) > 0.02] ** 2)) + 1e-9)
    ref = o[int(L53S1_ORIG[0] * SR):int(L53S1_ORIG[1] * SR)]
    d = (d * (rms(ref) / rms(d))).astype(np.float32)
    sp = speech_spans(d)
    colon = next((sp[i][1], sp[i + 1][0]) for i in range(len(sp) - 1) if sp[i + 1][0] - sp[i][1] >= 0.15)
    d = insert_silence(d, quietest(d, colon[0] + 0.02, colon[1] - 0.02), L53S1_COLON_ADD_S)
    d = fade_edges(d)
    sp_d, sp_52 = speech_spans(d), speech_spans(n52)
    z1 = int(round((L53S1_GAP_BEFORE_S - (len(n52) / SR - sp_52[-1][1]) - sp_d[0][0]) * SR))
    z2 = (c2 - B52) - z1 - len(d)
    assert z1 >= 0 and z2 >= 0, (z1, z2)
    # L55: widen its own full stop, share the freed time around it
    sp55 = speech_spans(n55)
    fs = next((sp55[i][1], sp55[i + 1][0]) for i in range(len(sp55) - 1) if sp55[i][1] > 4.0 and sp55[i + 1][0] - sp55[i][1] >= 0.3)
    n55w = insert_silence(n55, quietest(n55, fs[0] + 0.02, fs[1] - 0.02), L55_ADD_FULLSTOP_S)
    zd1 = int(round(L55_ADD_BEFORE_S * SR))
    z3 = (c3 - B55) - zd1 - (len(n55w) - len(n55))
    assert z3 >= 0, z3
    tail_o = fade_edges(o[c2:A55], head=True, tail=True)
    head_o = o[:A52].copy(); head_o = fade_edges(head_o, head=False, tail=True)
    last_o = fade_edges(o[c3:], head=True, tail=False)
    x = np.vstack([head_o, n52, Z(z1), d, Z(z2), tail_o, Z(zd1), n55w, Z(z3), last_o])
    v41_len = len(o) - (B52 - A52) - (B55 - A55) + len(n52) + len(n55)
    assert len(x) == v41_len, (len(x), v41_len)
    g_after = z2 / SR + (len(d) / SR - sp_d[-1][1]) + (66.28 - c2 / SR)
    log.append(f"  v4.2 {V42_STEM}: L53s1 take {len(d) / SR:.2f}s, gaps {L53S1_GAP_BEFORE_S:.2f} | ≈{g_after:.2f}; "
               f"cuts before «لن» {c2 / SR:.3f}, before «والمفارقة» {c3 / SR:.3f}; L55 +{L55_ADD_BEFORE_S:.2f} before, "
               f"+{L55_ADD_FULLSTOP_S:.2f} at «نصابها.» ({fs[0]:.2f}–{fs[1]:.2f}), {z3 / SR:.2f}s fill after; length unchanged")
    return x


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
        x_orig, v42_takes, v42_cuts = x.copy(), {}, {}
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
                v42_cuts[l["n"]] = (a_s, b_s)
                new = decode(REPLACE[l["n"]])
                new = new[int(EDGE_S * SR * 0.5):len(new) - int(EDGE_S * SR * 0.5)]  # keep the old take's own air
                rms = lambda y: float(np.sqrt(np.mean(y[np.abs(y).max(1) > 0.02] ** 2)) + 1e-9)
                new = (new * (rms(old) / rms(new))).astype(np.float32)
                fn = int(SPLICE_FADE_S * SR)
                head, tail = x[:int(a_s * SR)].copy(), x[int(b_s * SR):].copy()
                ramp = np.sin(np.linspace(0, np.pi / 2, fn))[:, None].astype(np.float32)
                head[-fn:] *= ramp[::-1]; tail[:fn] *= ramp
                new[:fn] *= ramp; new[-fn:] *= ramp[::-1]
                v42_takes[l["n"]] = new
                x = np.vstack([head, new, tail])
                print(f"  spliced L{l['n']}: old {b_s - a_s:.2f}s → new {len(new) / SR:.2f}s  (stem {stem} cut {a_s:.3f}–{b_s:.3f})")
            if V42 and stem == V42_STEM:
                v42_log = []
                x = assemble_v42(x_orig, v42_takes, v42_cuts, v42_log)
                print("\n".join(v42_log))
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
