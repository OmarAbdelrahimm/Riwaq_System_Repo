#!/usr/bin/env python3
"""scene_map_build.py: expand a per-line Scene Plan into a timed Scene Map + QC report.

Inputs
  plan     text plan: "L<line>" blocks, one shot per row "TECH | ASSETS | visual | SFX | ON-SCREEN"
  cues     cue_sheet.json from cue_merge.py (n, chapter, script_line, start, end, text, ...)
  assets   assets CSV (asset_id, status, ...)
  sfx      sfx pack CSV (file column)
  music    music plan JSON: [{"chapter": "...", "track": "...", "bpm_band": "...", "energy": n, ...}]

Rules enforced (Riwaq brief):
  * every spoken line covered; shots cut on cue pauses when possible; shot ≤ 5 s (FAIL above)
  * no technique above 25 % of runtime
  * every asset id exists and is not REJECTED; AI reconstructions (R*) must carry «إعادة تصور»
  * ≤ 1 SFX per shot and the SFX file must exist in the pack
  * re-hook (question / «تخيّل» / reveal) at least every 90 s

Usage
  python scripts/scene_map_build.py PLAN CUES ASSETS SFX MUSIC OUT_DIR [--end SECONDS]
"""
import argparse
import csv
import json
import math
import os
import re
from collections import Counter, defaultdict

MAX_SHOT = 5.0
MIN_SHOT = 1.0
TECH_CAP = 0.25
HOOK_GAP = 90.0
# re-hook markers: questions, «تخيّل», open-loop promises / pay-offs, myth-busts, paradoxes,
# stakes cliffhangers («خطأٌ واحد») and candour pivots («وللأمانة»)
_HARAKAT = re.compile(r"[\u064B-\u0652\u0670]")
def _strip(t):
    return _HARAKAT.sub("", t)
# E2 additions: direct-address pivots and pay-offs («توقّف عند», «لاحظ», «فكّر في», «لكنه نسي», «لم تنسَ», «أما المؤكد», «هل تسمع», «برأيك»…)
HOOK_RE = re.compile(_strip(r"؟|تخيّل|تذكُر|سنصل إليه|لكن أولًا|ربما سمعتَ|انتظرْ|المفارقة|الوعدُ|خطأٌ واحد|وللأمانة"
                            r"|توقّف عند|لاحظ ما|فكّر في|لكنه نسي|لم تنسَ|أما المؤكد|هل تسمع|برأيك|ابقَ معي|يومًا واحدًا|بطريقةٍ مختلفة|تأمّل"
                            # E3: memory plant / pay-off, «لكن» pivots into a reveal, «والمفارقة», «ولا واحد»
                            r"|احفظ هذه|ستعود إليها|ولا واحد|لكن خلف|لكن هذا كلُّه|وبقي تفصيلٌ|لنعُد"))
TECH_NAMES = {
    "KB": "Forensic Ken Burns", "PX": "Parallax 2.5D", "MAP": "Map (Vox/antique/3D)",
    "TL": "Timeline", "ARC": "Archive insert / evidence desk", "KT": "Kinetic type",
    "HL": "Highlight / annotation", "LOG": "Typewriter log", "PC": "Paper cut-out",
    "STOCK": "Licensed stock still / footage",
    # E3 (2026-12-13): original motion graphics + Focus FX v2 beats get their own share
    "MG": "Motion graphic (data / device)", "FX": "Focus FX (pull / loupe / lift / deal)",
    # E3 v3 director pass (2026-12-15): a cut to a tighter frame on the subject the VO names (replaces freehand marks)
    "CUT": "Cut-in (subject punch-in / reveal pull-out)",
}


HOLD = {}  # E3 v4.1: per-line delayed first cut (seconds), from "L<n> +<s>" headers; empty = legacy behaviour


def parse_plan(path):
    plan, cur = {}, None
    HOLD.clear()
    for raw in open(path, encoding="utf-8"):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^L(\d+)(?:\s+\+(\d*\.?\d+))?$", line)
        if m:
            cur = int(m[1])
            plan[cur] = []
            if m[2]:  # "L71 +0.40": this line's first cut lands 0.40 s after its first word (the previous shot holds)
                HOLD[cur] = float(m[2])
            continue
        parts = [p.strip() for p in line.split("|")]
        if cur is None or len(parts) != 5:
            raise SystemExit(f"bad plan row: {line}")
        tech, assets, visual, sfx, onscreen = parts
        if tech not in TECH_NAMES:
            raise SystemExit(f"unknown TECH {tech} in L{cur}")
        plan[cur].append({"tech": tech, "assets": [a for a in assets.split("+") if a and a != "-"],
                          "visual": visual, "sfx": sfx, "onscreen": onscreen})
    return plan


def cut_points(s, e, k, pauses):
    """k shots in [s, e): choose k-1 cuts, snapping to cue pauses near equal division."""
    cuts, last = [], s
    for i in range(1, k):
        target = s + i * (e - s) / k
        near = [p for p in pauses if last + MIN_SHOT <= p <= e - MIN_SHOT * (k - i)]
        best = min(near, key=lambda p: abs(p - target)) if near else None
        c = best if best is not None and abs(best - target) <= 1.2 else target
        c = max(c, last + MIN_SHOT)
        cuts.append(c)
        last = c
    b = [s] + cuts + [e]
    if max(b[i + 1] - b[i] for i in range(k)) > MAX_SHOT:  # snapping broke the cap → equal split
        b = [s + i * (e - s) / k for i in range(k + 1)]
    return b


def main():
    ap = argparse.ArgumentParser()
    for a in ("plan", "cues", "assets", "sfx", "music", "out"):
        ap.add_argument(a)
    ap.add_argument("--end", type=float, default=None)
    ap.add_argument("--prefix", default="E1", help="shot id prefix, e.g. E2")
    ap.add_argument("--ai-label", choices=["screen", "docs"], default="screen",
                    help="screen = R* shots must show «إعادة تصور» (legacy); docs = label lives in the assets CSV only "
                         "(owner 2026-12-06: no AI labels on screen, disclosure via YouTube)")
    a = ap.parse_args()

    plan = parse_plan(a.plan)
    cues = json.load(open(a.cues, encoding="utf-8"))
    assets = {r["asset_id"]: r for r in csv.DictReader(open(a.assets, encoding="utf-8"))}
    sfx_files = {r["file"].replace(".wav", "") for r in csv.DictReader(open(a.sfx, encoding="utf-8-sig"))}
    music = {m["chapter"]: m for m in json.load(open(a.music, encoding="utf-8"))}

    by_line = defaultdict(list)
    for c in cues:
        by_line[c["script_line"]].append(c)
    lines = sorted(by_line)
    end = a.end or cues[-1]["end"]
    errors, warns, shots = [], [], []

    for i, ln in enumerate(lines):
        cs = by_line[ln]
        s = 0.0 if i == 0 else cs[0]["start"] + HOLD.get(ln, 0.0)
        e = by_line[lines[i + 1]][0]["start"] + HOLD.get(lines[i + 1], 0.0) if i + 1 < len(lines) else end
        need = math.ceil((e - s) / MAX_SHOT - 1e-9)
        sp = plan.get(ln)
        if not sp:
            errors.append(f"L{ln}: no shots planned")
            continue
        if len(sp) < need:
            errors.append(f"L{ln}: {len(sp)} shots for {e - s:.1f} s (need ≥ {need})")
        pauses = [(cs[j]["end"] + cs[j + 1]["start"]) / 2 for j in range(len(cs) - 1)]
        bounds = cut_points(s, e, len(sp), pauses)
        for j, sh in enumerate(sp):
            t0, t1 = bounds[j], bounds[j + 1]
            ch = cs[0]["chapter"]
            shots.append({
                "shot_id": f"{a.prefix}-{len(shots) + 1:03d}", "chapter": ch, "script_line": ln,
                "tag": cs[0]["tag"], "start": round(t0, 3), "end": round(t1, 3),
                "dur": round(t1 - t0, 3), "technique": sh["tech"],
                "technique_name": TECH_NAMES[sh["tech"]], "assets": "+".join(sh["assets"]),
                "visual": sh["visual"], "sfx": sh["sfx"], "on_screen": sh["onscreen"],
                "music": music.get(ch, {}).get("track", ""),
                "energy": music.get(ch, {}).get("energy", ""),
                "vo_text": " ".join(c["text"] for c in cs if c["start"] < t1 and c["end"] > t0),
            })
    plan_extra = sorted(set(plan) - set(lines))
    if plan_extra:
        warns.append(f"plan lines without spoken cues (ignored): {plan_extra}")

    # ── QC ──
    tech_time = Counter()
    for sh in shots:
        tech_time[sh["technique"]] += sh["dur"]
        if sh["dur"] > MAX_SHOT + 1e-6:
            errors.append(f"{sh['shot_id']} L{sh['script_line']}: {sh['dur']:.2f} s > {MAX_SHOT} s")
        for aid in sh["assets"].split("+"):
            if not aid:
                continue
            if aid not in assets:
                errors.append(f"{sh['shot_id']}: unknown asset {aid}")
            elif assets[aid]["status"] == "REJECTED":
                errors.append(f"{sh['shot_id']}: REJECTED asset {aid}")
            if aid.startswith("R") and a.ai_label == "screen" and "إعادة تصور" not in sh["on_screen"]:
                errors.append(f"{sh['shot_id']}: AI asset {aid} without «إعادة تصور» label")
            if aid.startswith("R") and a.ai_label == "docs" and aid in assets and "إعادة تصور" not in assets[aid].get("usage_note", ""):
                errors.append(f"{sh['shot_id']}: AI asset {aid} not labelled «إعادة تصور» in the assets CSV")
            if a.ai_label == "docs" and "إعادة تصور" in sh["on_screen"]:
                errors.append(f"{sh['shot_id']}: «إعادة تصور» must not appear on screen (docs-only policy)")
        sfx = sh["sfx"]
        if sfx != "-":
            names = re.findall(r"[a-z_0-9]+", sfx.split("(")[0])
            if len(names) != 1:
                errors.append(f"{sh['shot_id']}: more than one SFX ({sfx})")
            elif names[0] not in sfx_files:
                errors.append(f"{sh['shot_id']}: SFX not in pack ({names[0]})")
    total = sum(tech_time.values())
    share = {k: v / total for k, v in tech_time.items()}
    for k, v in share.items():
        if v > TECH_CAP:
            errors.append(f"technique {k} = {v:.1%} > {TECH_CAP:.0%}")

    hook_times = [c["start"] for c in cues if HOOK_RE.search(_strip(c["text"]))]
    hook_times = sorted(set([0.0] + hook_times + [end]))
    gaps = [(hook_times[i], hook_times[i + 1] - hook_times[i]) for i in range(len(hook_times) - 1)]
    worst = max(gaps, key=lambda g: g[1])
    if worst[1] > HOOK_GAP:
        warns.append(f"re-hook gap {worst[1]:.0f} s starting at {worst[0]:.0f} s (> {HOOK_GAP:.0f} s)")

    sfx_count = sum(1 for sh in shots if sh["sfx"] != "-")
    asset_use = Counter(aid for sh in shots for aid in sh["assets"].split("+") if aid)
    status_time = Counter()
    for sh in shots:
        kinds = {assets[x]["status"] for x in sh["assets"].split("+") if x in assets} or {"BUILD"}
        status_time["TO_GENERATE" if "TO_GENERATE" in kinds else
                    "CANDIDATE" if "CANDIDATE" in kinds else
                    "NEEDS_FIX" if "NEEDS_FIX" in kinds else
                    "VERIFIED" if "VERIFIED" in kinds else
                    "READY" if "READY" in kinds else "BUILD"] += sh["dur"]

    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, "scene_map.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(shots[0].keys()))
        w.writeheader()
        w.writerows(shots)
    json.dump(shots, open(os.path.join(a.out, "scene_map.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    qc = {
        "shots": len(shots), "runtime_s": round(end, 2),
        "mean_shot_s": round(total / len(shots), 2), "max_shot_s": max(sh["dur"] for sh in shots),
        "technique_share": {k: round(v, 3) for k, v in sorted(share.items(), key=lambda x: -x[1])},
        "sfx_events": sfx_count, "assets_used": dict(asset_use.most_common()),
        "asset_status_time_s": {k: round(v, 1) for k, v in status_time.items()},
        "rehook_max_gap": {"start_s": round(worst[0], 1), "gap_s": round(worst[1], 1)},
        "errors": errors, "warnings": warns,
    }
    json.dump(qc, open(os.path.join(a.out, "scene_map_qc.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in qc.items() if k != "assets_used"}, ensure_ascii=False, indent=1))
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
