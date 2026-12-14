#!/usr/bin/env python3
"""E3 mix plan: VO + scene-level original score + forged SFX/ambience + pre-reveal silences, all from scene_map.json.

Usage (repo root):
  /tmp/venv/bin/python scripts/sfx_forge.py    public/projects/THE_OBEDIENCE_TAPES/sfx
  /tmp/venv/bin/python scripts/sfx_forge_e3.py public/projects/THE_OBEDIENCE_TAPES/sfx
  /tmp/venv/bin/python scripts/score_forge.py  episode/THE_OBEDIENCE_TAPES/phase3/score_plan_E3.json
  /tmp/venv/bin/python episode/THE_OBEDIENCE_TAPES/phase3/build_mix_plan_E3.py
  FFMPEG=/tmp/ffmpeg /tmp/venv/bin/python scripts/mix_doc.py episode/THE_OBEDIENCE_TAPES/phase3/mix_plan_E3.json
  # mastering: mix_doc stops at ≈ −14.5 (two-pass loudnorm is peak-bound), so a light limiter brings it to −14.1 / TP −1.6:
  /tmp/ffmpeg -i /tmp/e3/mix/mix_master_48k.wav -af "volume=1.8dB,alimiter=limit=0.70:attack=1:release=80:level=disabled" \
      -c:a pcm_s24le /tmp/e3/mix/mix_master_lim.wav
  # mux: -itsoffset -0.021333 (AAC priming) + apad -t <picture length>
Owner rules: no chapter-level music (scene-level segments only); the end screen is music only; no screams/voices in SFX.
"""
import json
import os

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP))
SFX = os.path.join(ROOT, "public/projects/THE_OBEDIENCE_TAPES/sfx")
VO = os.path.join(ROOT, "public/projects/THE_OBEDIENCE_TAPES/vo/E3_VO_MASTER.mp3")
OUT_DIR = "/tmp/e3/mix"
VO_END = 825.9
PICTURE_END = 840.9
shots = json.load(open(os.path.join(EP, "phase2", "scene_map.json"), encoding="utf-8"))
SCORE = json.load(open(os.path.join(HERE, "score_plan_E3.json"), encoding="utf-8"))

KIND = {  # name prefix → (kind, peak dBFS)
    "whoosh": ("whoosh", -16), "riser": ("riser", -16), "reverse_swell": ("riser", -15), "impact": ("impact", -12),
    "stamp": ("stamp", -14), "paper": ("paper", -19), "page_flip": ("paper", -18), "typewriter": ("typewriter", -19),
    "quill": ("ink", -21),
    # E3 device / tape sounds: the switch is the episode's one hard sound (step ④), so it stays clear but under the VO
    "switch_click_01": ("foley", -12), "switch_click_02": ("foley", -14), "relay_clunk": ("foley", -15),
    "tape_start": ("foley", -16), "tape_stop": ("foley", -16), "splice_cut": ("transition", -14),
    "room_drop": ("tension", -15), "headphones_on": ("foley", -18),
}
AMB_LUFS = {"fluorescent_hum_loop": -38, "courtroom_tone_loop": -36, "reel_spin_loop": -40, "stopwatch_tick_loop": -37,
            "drone_tension_low": -34}
os.makedirs(OUT_DIR, exist_ok=True)
loops_dir = os.path.join(OUT_DIR, "loops")
os.makedirs(loops_dir, exist_ok=True)


def tiled(name, secs):
    x, sr = sf.read(os.path.join(SFX, name + ".wav"), always_2d=True)
    reps = int(np.ceil(secs * sr / len(x))) + 1
    y = np.tile(x, (reps, 1))[: int(secs * sr) + sr]
    p = os.path.join(loops_dir, f"{name}_{int(secs)}s.wav")
    sf.write(p, y, sr, subtype="PCM_24")
    return p


plan = {"vo": VO, "out_dir": OUT_DIR, "bed_lufs": -27, "duck_db": 8, "gap_min_s": 0.8,
        "music": [], "ambience": [], "sfx": [], "silences": [], "target_lufs": -13.8, "true_peak": -1.7,  # AAC encode costs ≈0.1 LU and lifts TP ≈0.5 dB
       
        "tail_s": round(PICTURE_END - VO_END, 3)}
for i, s in enumerate(shots):
    name = s["sfx"]
    if name in ("-", ""):
        continue
    if name in AMB_LUFS:  # ambience bed: this shot + following shots of the same chapter, ≤ 14 s
        end = s["end"]
        for t in shots[i + 1:]:
            if t["chapter"] != s["chapter"] or t["start"] - s["start"] > 14:
                break
            end = t["end"]
        plan["ambience"].append({"file": tiled(name, end - s["start"] + 2), "start": round(s["start"], 3), "end": round(end, 3),
                                 "lufs": AMB_LUFS[name], "fade": 1.2, "label": s["shot_id"]})
        continue
    kind, peak = next(((k, p) for pre, (k, p) in KIND.items() if name.startswith(pre)), ("misc", -18))
    # TapeSplice shots: the splice sound lands on the cut; foley/ink a beat into the shot
    at = s["start"] + (0.35 if kind in ("foley", "ink", "stamp") else 0.0)
    plan["sfx"].append({"file": os.path.join(SFX, name + ".wav"), "at": round(at, 3), "kind": kind, "peak_db": peak,
                        "lead_ms": 15 if kind in ("whoosh", "transition") else 0, "label": s["shot_id"]})

# pre-reveal silences: music + ambience drop out just before the turning lines
REVEALS = {71.8: "L10 «وما سمعاه…»", 497.3: "L49 step ④ never skipped", 511.9: "L51 ٪٤٨٫٤",
           621.4: "L60 baseline tapes missing", 719.5: "L69 «رجلان، وشريطان»", 819.2: "L79 last line"}
for at, why in REVEALS.items():
    plan["silences"].append({"at": at, "dur": 0.8, "label": why})

# scene-level score
HIT_START = {"build_to_title", "analyst_build"}
TRIM = {"hook_mystery": 0.0, "night": -0.5, "suspense": -1.0, "memorial": -1.0, "curious_pluck": -1.5,
        "climax_build": -0.5, "signal_pulse": -1.0, "dawn": -0.5, "outro_theme": 0.0}
for s in SCORE["segments"]:
    tail = s.get("tail", 1.5)
    plan["music"].append({
        "file": os.path.join(SCORE["out_dir"], f"score_{s['id']}_{s['mood']}.wav"),
        "start": s["start"], "end": round(s["end"] + tail, 3), "src_offset": 0.0,
        "fade_in": 0.05 if s["mood"] in HIT_START else 0.6, "fade_out": max(0.1, min(1.5, tail)),
        "trim_db": TRIM.get(s["mood"], 0.0), "label": f"{s['id']} {s['mood']} — {s.get('scene', '')}"})
# end screen: same outro file, split at the last VO word so only the music-only end screen is lifted
o = next(c for c in plan["music"] if "outro_theme" in c["label"])
end_screen = dict(o, start=VO_END, src_offset=round(VO_END - o["start"], 3), fade_in=0.25, trim_db=2.5,
                  label=o["label"] + " [end screen lift]")
o.update(end=VO_END + 0.25, fade_out=0.25)
plan["music"].append(end_screen)
plan["note"] = ("E3 ROUGH CUT v2 MIX — VO voice-03 + original scene-level score (score_forge) + forged SFX/ambience "
                "(sfx_forge + sfx_forge_e3). −14 LUFS (WAV −13.8 → AAC ≈ −14) / TP ≤ −1 after AAC / 48 kHz. 100 % original audio.")
dst = os.path.join(HERE, "mix_plan_E3.json")
json.dump(plan, open(dst, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"plan → {dst}: {len(plan['music'])} music cues, {len(plan['sfx'])} sfx, {len(plan['ambience'])} ambience, "
      f"{len(plan['silences'])} silences")
