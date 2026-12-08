#!/usr/bin/env python3
"""E2 final mix plan = rough-cut review plan (VO + SFX + ambience + pre-reveal silences)
+ the scene-by-scene original score (scripts/score_forge_e2.py, phase3/score_plan_E2.json).

Usage (repo root):
  /tmp/venv/bin/python scripts/score_forge_e2.py episode/THE_TRIAL_OF_COFFEE/phase3/score_plan_E2.json
  /tmp/venv/bin/python episode/THE_TRIAL_OF_COFFEE/phase4/build_mix_plan_E2.py
  FFMPEG=/tmp/ffmpeg /tmp/venv/bin/python scripts/mix_doc.py episode/THE_TRIAL_OF_COFFEE/phase4/mix_plan_E2.json
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
OUT_DIR = "/tmp/e2/mix_final"
SCORE = json.load(open(os.path.join(EP, "phase3", "score_plan_E2.json"), encoding="utf-8"))

# 1) VO + SFX + ambience + silences (same builder as the approved rough cut)
rc_plan = os.path.join(OUT_DIR, "mix_plan_rc_base.json")
subprocess.run([sys.executable, os.path.join(EP, "phase3", "build_rc_mix_plan.py"), "/tmp/e2/sfx", rc_plan], check=True)
plan = json.load(open(rc_plan, encoding="utf-8"))

# 2) score cues
HIT_START = {"title_theme", "ban_fire", "zamzam", "ten_days"}
TRIM = {"riot": 1.5, "ban_fire": 1.0, "title_theme": 1.0, "istanbul": 0.5, "outro_theme": -0.5,
        "lone_voice": -1.5, "zamzam": -1.0, "question": -1.5, "sufi_night": -0.5, "night_circle": -0.5}
music = []
for s in SCORE["segments"]:
    tail = s.get("tail", 1.5)
    music.append({
        "file": os.path.join(SCORE["out_dir"], f"score_{s['id']}_{s['mood']}.wav"),
        "start": s["start"], "end": round(s["end"] + tail, 3), "src_offset": 0.0,
        "fade_in": 0.05 if s["mood"] in HIT_START else 0.6,
        "fade_out": max(0.1, min(1.5, tail)), "trim_db": TRIM.get(s["mood"], 0.0),
        "label": f"{s['id']} {s['mood']} — {s.get('scene', '')}",
    })
# end screen: same outro file, split at the last VO word so only the music-only end screen gets lifted
VO_LAST = 729.9
o = next(c for c in music if "outro_theme" in c["label"])
end_screen = dict(o, start=VO_LAST, src_offset=round(VO_LAST - o["start"], 3), fade_in=0.25, trim_db=2.5,
                  label=o["label"] + " [end screen lift]")
o.update(end=VO_LAST + 0.25, fade_out=0.25)
music.append(end_screen)
plan.update({
    "out_dir": OUT_DIR,
    "music": music,
    "tail_s": 15.1,              # VO 729.95 s → picture 745.0 s (music-only end screen)
    "note": "E2 FINAL MIX — VO voice-03 + original score (score_forge_e2) + forged SFX/ambience. "
            "−14 LUFS / TP −1.5 / 48 kHz. Music fully original (no third-party material).",
})
dst = os.path.join(HERE, "mix_plan_E2.json")
json.dump(plan, open(dst, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"plan → {dst}: {len(music)} music cues, {len(plan['sfx'])} sfx, {len(plan['ambience'])} ambience, {len(plan['silences'])} silences")
