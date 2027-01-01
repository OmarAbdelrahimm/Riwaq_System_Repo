#!/usr/bin/env python3
"""E2 rough-cut review mix plan: VO + SFX + ambience from scene_map.json (NO music yet — owner rule:
procedural music only when asked; music source is decided at the rough-cut gate).

Usage: /tmp/venv/bin/python episode/THE_TRIAL_OF_COFFEE/phase3/build_rc_mix_plan.py [SFX_DIR] [OUT_PLAN]
  SFX_DIR  forged SFX (scripts/sfx_forge.py + scripts/sfx_forge_e2.py), default /tmp/e2/sfx
Loops (ambience) are pre-tiled to their needed length (mix_doc does not loop).
"""
import json
import os
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
SFX = sys.argv[1] if len(sys.argv) > 1 else "/tmp/e2/sfx"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/e2/mix_rc/mix_plan_rc.json"
shots = json.load(open(os.path.join(EP, "phase2", "scene_map.json"), encoding="utf-8"))

KIND = {  # name prefix → (kind, peak dBFS)
    "whoosh": ("whoosh", -16), "riser": ("riser", -16), "reverse_swell": ("riser", -15), "impact": ("impact", -11),
    "stamp": ("stamp", -13), "paper": ("paper", -19), "page_flip": ("paper", -18), "typewriter": ("typewriter", -19),
    "quill": ("ink", -21), "heartbeat": ("tension", -16), "cup_set_wood": ("foley", -12), "coffee_pour": ("foley", -17),
    "lamp_snuff": ("foley", -18), "pottery_smash": ("foley", -13), "coins_clink": ("foley", -16), "seal_press": ("foley", -14),
    "crier": ("voice_fx", -20),
}
AMB_LUFS = {"crowd_murmur_loop": -36, "crowd_unrest_loop": -33, "fire_crackle_loop": -36, "harbour_gulls_loop": -37,
            "amb_wind_desert_loop": -38, "drone_tension_low": -34}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
loops_dir = os.path.join(os.path.dirname(OUT), "loops")
os.makedirs(loops_dir, exist_ok=True)


def tiled(name, secs):
    x, sr = sf.read(os.path.join(SFX, name + ".wav"), always_2d=True)
    reps = int(np.ceil(secs * sr / len(x))) + 1
    y = np.tile(x, (reps, 1))[: int(secs * sr) + sr]
    p = os.path.join(loops_dir, f"{name}_{int(secs)}s.wav")
    sf.write(p, y, sr, subtype="PCM_24")
    return p


plan = {"vo": "/tmp/e2/E2_VO_MASTER_48k24.wav", "out_dir": os.path.dirname(OUT), "bed_lufs": -27, "duck_db": 9, "gap_min_s": 0.8,
        "music": [], "ambience": [], "sfx": [], "silences": [], "target_lufs": -14, "true_peak": -1.5,
        "note": "ROUGH-CUT REVIEW MIX — VO + SFX + ambience only; music pending owner decision (Drive / YTAL / score_forge)."}
for i, s in enumerate(shots):
    name = s["sfx"]
    if name in ("-", ""):
        continue
    if name in AMB_LUFS:
        # ambience: this shot + following shots of the same line/chapter, ≤ 14 s
        end = s["end"]
        for t in shots[i + 1:]:
            if t["chapter"] != s["chapter"] or t["start"] - s["start"] > 14:
                break
            end = t["end"]
        plan["ambience"].append({"file": tiled(name, end - s["start"] + 2), "start": round(s["start"], 3), "end": round(end, 3),
                                 "lufs": AMB_LUFS[name], "fade": 1.2, "label": s["shot_id"]})
        continue
    kind, peak = next(((k, p) for pre, (k, p) in KIND.items() if name.startswith(pre)), ("misc", -18))
    at = s["start"] + (0.35 if kind in ("foley", "ink", "stamp", "voice_fx") else 0.0)
    plan["sfx"].append({"file": os.path.join(SFX, name + ".wav"), "at": round(at, 3), "kind": kind, "peak_db": peak,
                        "lead_ms": 15 if kind == "whoosh" else 0, "label": s["shot_id"]})
# pre-reveal silences (0.9 s pauses in the VO before the five reveals)
for at in (41.818, 272.28, 318.26, 651.375, 721.158):
    plan["silences"].append({"at": at, "dur": 0.8})
json.dump(plan, open(OUT, "w"), indent=1, ensure_ascii=False)
print(f"plan → {OUT}: {len(plan['sfx'])} sfx, {len(plan['ambience'])} ambience beds")
