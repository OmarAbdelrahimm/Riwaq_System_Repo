#!/usr/bin/env python3
"""director_pass_v3.py: E3 v3 picture pass on phase2/scene_plan_E3.txt (idempotent).

Owner notes 2026-12-15 (Rough Cut v2):
  1. «الدايرة الحمرا ملهاش معنى»: freehand circles and floating hand notes were decoration, not information.
     → every HL row is replaced: a CUT-IN to the real subject (no mark), a designed KT card on a photo bed
       (only when a number or phrase is worth remembering), or the «المساران» overlap graphic.
  2. «سرّع إيقاع المونتاج» (the VO keeps its length): the rhythm pass adds cut-ins (same image, tighter frame on a
     listed subject) to lines whose shots run long, towards a per-chapter target shot length.
     Held silences and the ending are left to breathe.

Rules (docs/skills/riwaq-documentary/DIRECTOR_PASS.md §2):
  * a cut-in frames a subject from phase3/subject_points_E3.json (never a face, never a Pexels print)
  * ≤ 1 cut-in per parent shot; never two cut-ins of the same image back to back
  * every shot ≥ 1.6 s after the pass (a cut-in shorter than that reads as a flash)
  * the auto rows carry the tag «(rhythm)» so re-running replaces them instead of stacking them

Usage: python3 episode/THE_OBEDIENCE_TAPES/phase3/director_pass_v3.py   (then scene_map_build.py, check_e3_density.py)
"""
import json
import os
import re
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
PLAN = os.path.join(EP, "phase2", "scene_plan_E3.txt")
CUES = os.path.join(EP, "phase1", "cue_sheet.json")
PTS = {k: v for k, v in json.load(open(os.path.join(HERE, "subject_points_E3.json"), encoding="utf-8")).items() if not k.startswith("_")}

# ── 1. HL replacements (keyed by the v2 row's TECH | ASSET | directive) ──
def cut(asset, x, y, what, z=1.32, to=None, sfx="-"):
    zz = f" to={to}" if to else ""
    return f"CUT | {asset} | [cut fx={x} fy={y} z={z}{zz}] Cut-in: {what} | {sfx} | -"

def kt(asset, text, note, sfx="-"):
    return f"KT | B01 | [kt] {note} on photo bed ({asset}) | {sfx} | {text}"

HL_MAP = {
    "HL | R04 | [hand x=1450 y=260]": cut("R04", .40, .50, "the coat and clipboard, the calm voice"),
    "HL | R01 | [hand x=1500 y=300] Freeze on the hand at the last switch": cut("R01", .36, .80, "the hand at the switch row", z=1.38),
    "HL | R17 | [hand x=1450 y=320]": cut("R17", .65, .35, "the headphones on the transcripts"),
    "HL | R26 | [hand x=1450 y=280]": cut("R26", .55, .65, "the interpreters' desk"),
    "HL | R10 | [circle x=880 y=520 r=260]": cut("R10", .45, .75, "the typed report"),
    "HL | R27 | [hand x=1500 y=280]": cut("R27", .43, .43, "the handshake"),
    "HL | R18 | [hand x=1500 y=280] XXX": kt("R18", "XXX", "XXX, the last two switches —"),
    "HL | R28 | [hand x=1450 y=280] The word list read into the microphone": cut("R28", .27, .25, "the microphone — step one"),
    "HL | R01 | [hand x=1500 y=300] The teacher judges": cut("R01", .30, .66, "the switch row — the teacher judges"),
    "HL | R19 | [hand x=1450 y=280]": cut("R19", .48, .35, "the procedure on the clipboard"),
    "HL | R21 | [hand x=1450 y=300] 150 V": cut("R21", .52, .37, "the wall speaker — 150 V", sfx="switch_click_02"),
    "HL | R31 | [hand x=1450 y=300]": cut("R31", .52, .40, "the closed door — 285 V (nothing shown, nothing heard)", sfx="switch_click_01"),
    "HL | R29 | [hand x=1450 y=280]": cut("R29", .60, .55, "the forms and pens — the predictions"),
    "HL | R01 | [hand x=820 y=250]": cut("R01", .58, .32, "the grey coat — responsibility moves to him"),
    "HL | R03 | [hand x=1450 y=300] The touch condition": kt("R03", "٣٠٪ حين يلمسه", "The touch condition —"),
    "HL | R01 | [hand x=1400 y=880]": cut("R01", .50, .50, "pull out: the whole room, the arrangement", z=1.34, to=1.02),
    "HL | R18 | [hand x=1450 y=260]": cut("R18", .40, .40, "the lit lamps — did they believe it?", z=1.26),
    "HL | R10 | [hand x=1450 y=900]": cut("R10", .45, .75, "the report pages"),
    "HL | R18 | [hand x=1450 y=280]": cut("R18", .38, .66, "the switches — did he press?", z=1.26),
    "HL | R30 | [hand x=1450 y=260]": cut("R30", .66, .75, "the 2026 coding sheet"),
    "HL | R01 | [circle x=560 y=640 r=220]": kt("R18", "ولا مرةً واحدة", "Heavy, after the beat — the switch row, no figure behind the words —", sfx="impact_soft_low"),
    "HL | B05 | [hand x=1450 y=260]": cut("R21", .52, .37, "the speaker — the protest still coming through"),
    "HL | R28 | [hand x=1450 y=280] The word list again": cut("R28", .27, .25, "the microphone again — a memory question"),
    "HL | R24 | [hand x=1450 y=300]": kt("R24", "الرافضون: أقلّ من ١٠٪", "The refusers —"),
    "HL | R19 | [hand x=1400 y=300]": cut("R19", .68, .42, "the stopwatch — nobody corrected it"),
    "HL | R03 | [hand x=1450 y=300] Hand note by the chair": cut("R03", .45, .66, "the straps"),
    "HL | R08 | [circle x=960 y=520 r=280]": kt("R08", "مفقودة", "The missing baseline tapes —", sfx="room_drop_01"),
    "HL | R15 | [hand x=1450 y=300]": kt("R15", "موظفٌ صغير؟", "Struck through in red —"),
    "HL | R23 | [hand x=1450 y=300]": kt("R23", "قبل ٤ أيام", "Spring 1962 —"),
    "HL | R01 | [hand x=1450 y=280] Hand note over the lab": kt("R34", "الطاعة حقيقية", "The verdict, plain — the modern replica lab, empty —"),
    "HL | R21 | [hand x=1450 y=300] Hand note by the speaker": cut("R21", .52, .37, "the speaker — attention wearing away", z=1.28),
    "HL | R01 | [hand x=1450 y=280] The story": cut("R01", .50, .50, "pull out: the story everyone knows", z=1.34, to=1.02),
}

# ── 1b. editor's inserts: a second, different image where a line sits on one long graphic (tag «(dp3)») ──
INSERT_AFTER = [
    ("MG | B05 | [tracks mode=plain] Two tracks drawn close together", "KB | R27 | [kb fx=.43 fy=.43 z=1.14] Two hands meet — people who knew each other (dp3) | - | -"),
    ("MG | M02 | [dots total=23 lit=18", "KB | R22 | [kb fx=.5 fy=.6 z=1.12] The historian's desk — variation after variation (dp3) | - | -"),
    ("MG | M05 | [stat v=29%]", "KB | R30 | [kb fx=.66 fy=.75 z=1.12] The coding sheet — counted cycle by cycle (dp3) | - | -"),
    ("MG | B05 | [tracks mode=plain] Two tracks |", "KB | R17 | [kb fx=.55 fy=.68 z=1.12] The transcripts — what the story said (dp3) | - | -"),
    ("FX | B11+R09+R14 | [compare]", "KB | R33 | [kb fx=.55 fy=.55 z=1.12] The box of tapes (dp3) | - | -"),
]

# ── 2. rhythm pass ──
TARGET = {"00_intro": 2.75, "01_jerusalem": 2.8, "02_yale": 2.7, "03_archive": 2.8, "04_tapes": 2.6, "05_sassen": 3.0, "06_verdict": 3.1}
HOLD_LINES = {49, 57, 66, 78, 79}   # held silences + the ending: the picture holds
MIN_SHOT = 1.6
MAX_RHYTHM = 44   # keeps CUT under the 25 % technique cap (by screen time)
ELIGIBLE = re.compile(r"^\[(kb|px|fp|lift|loupe)\b")


def focus_of(visual):
    m = re.match(r"^\[(kb|fp|loupe|lift)\s+([^\]]*)\]", visual)
    if not m:
        return None
    a = dict(t.split("=") for t in m.group(2).split() if "=" in t)
    try:
        if m.group(1) == "kb":
            return float(a["fx"]), float(a["fy"])
        return float(a["x"]), float(a["y"])
    except (KeyError, ValueError):
        return None


def pick_subject(asset, visual, used):
    pts = PTS.get(asset)
    if not pts:
        return None
    f = focus_of(visual)
    order = sorted(pts, key=lambda p: (p[2] in used, ((p[0] - f[0]) ** 2 + (p[1] - f[1]) ** 2) if f else 0))
    return order[0]


def main():
    rows = open(PLAN, encoding="utf-8").read().split("\n")
    # strip earlier auto rows, apply HL replacements
    out, hl_done = [], 0
    for r in rows:
        if "(rhythm)" in r or "(dp3)" in r:
            continue
        if r.startswith("HL |"):
            key = next((k for k in HL_MAP if r.startswith(k)), None)
            if key is None:
                raise SystemExit(f"unmapped HL row: {r}")
            r = HL_MAP[key]
            hl_done += 1
        out.append(r)
        for pre, ins in INSERT_AFTER:
            if r.startswith(pre):
                out.append(ins)
    rows = out

    cues = json.load(open(CUES, encoding="utf-8"))
    by_line = defaultdict(list)
    for c in cues:
        by_line[c["script_line"]].append(c)
    lines = sorted(by_line)
    span = {}
    for i, ln in enumerate(lines):
        s = 0.0 if i == 0 else by_line[ln][0]["start"]
        e = by_line[lines[i + 1]][0]["start"] if i + 1 < len(lines) else json.load(open(os.path.join(EP, "phase1", "silence_plan.json")))["vo_end"]
        span[ln] = (e - s, by_line[ln][0]["chapter"])

    # group plan rows by line block
    blocks, cur = [], None
    for r in rows:
        m = re.match(r"^L(\d+)$", r.strip())
        if m:
            cur = {"n": int(m.group(1)), "head": r, "rows": []}
            blocks.append(cur)
        elif cur is not None and r.count("|") == 4 and not r.lstrip().startswith("#"):
            cur["rows"].append(r)
        else:
            blocks.append({"raw": r}) if cur is None else cur.setdefault("tail", []).append(r)

    added, log = 0, []
    for b in blocks:
        if "n" not in b or b["n"] not in span or b["n"] in HOLD_LINES:
            continue
        dur, ch = span[b["n"]]
        n = len(b["rows"])
        want = min(int(round(dur / TARGET.get(ch, 2.8))), int(dur // MIN_SHOT))
        need = want - n
        if need <= 0:
            continue
        new, used = [], set()
        for k, r in enumerate(b["rows"]):
            new.append(r)
            if need <= 0 or added >= MAX_RHYTHM:
                continue
            tech, assets, visual, sfx, ons = [p.strip() for p in r.split("|")]
            ids = [a for a in assets.split("+") if a]
            if tech not in ("KB", "PX", "FX") or len(ids) != 1 or not ids[0].startswith("R") or not ELIGIBLE.match(visual):
                continue
            nxt = b["rows"][k + 1] if k + 1 < len(b["rows"]) else ""
            if f"| {ids[0]} | [cut" in nxt:
                continue
            p = pick_subject(ids[0], visual, used)
            if p is None:
                continue
            used.add(p[2])
            z = 1.26 if ids[0] in ("R18",) else 1.32
            new.append(f"CUT | {ids[0]} | [cut fx={p[0]} fy={p[1]} z={z}] Cut-in (rhythm): {p[2]} | - | -")
            need -= 1
            added += 1
            log.append((b["n"], ids[0], p[2]))
        b["rows"] = new

    text = []
    for b in blocks:
        if "raw" in b:
            text.append(b["raw"])
            continue
        text.append(b["head"])
        text.extend(b["rows"])
        text.extend(b.get("tail", []))
    open(PLAN, "w", encoding="utf-8").write("\n".join(text))
    print(f"HL rows replaced: {hl_done} · rhythm cut-ins added: {added}")
    for n, a, w in log[:200]:
        pass


if __name__ == "__main__":
    main()
