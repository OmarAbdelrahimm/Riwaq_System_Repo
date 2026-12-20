#!/usr/bin/env python3
"""E1 final mix plan v2 — per-scene score (scripts/score_forge.py) + 2 library tracks.

Replaces the Phase 3 chapter-level library mapping the owner rejected («المزيكا مش مناسبة»).
Each score segment = one dramatic scene (see phase4/score_plan_E1.json → "scene").
Library kept only where it fits the scene better than the score:
  * s05 dawn field → 12 Mornings (Audionautix, CC BY 4.0 — credit)
  * s06 the German analyst → A Hand In The Dark (YouTube Audio Library)
Silences preserved: 0.5 s before L59 «سيقصفك», 1.0 s before L77 reveal.
SFX / ambience logic identical to phase3/build_mix_plan.py.

Usage: python build_mix_plan_v2.py SCENE_MAP_JSON SCORE_PLAN SCORE_DIR VO_WAV MUSIC_DIR SFX_DIR AMB_DIR OUT_JSON MIX_OUT
"""
import json, re, sys

scene_map, score_plan, score_dir, vo, mdir, sdir, adir, out_json, mix_out = sys.argv[1:10]
shots = json.load(open(scene_map, encoding="utf-8"))
segs = json.load(open(score_plan, encoding="utf-8"))["segments"]
END, TAIL = 872.667, 4.0
line_start, ch_start = {}, {}
for s in shots:
    line_start.setdefault(s["script_line"], s["start"])
    ch_start.setdefault(s["chapter"], s["start"])
L = line_start

LIB = {"s05": (f"{mdir}/12 Mornings - Audionautix.mp3", 0.0, -1, "dawn_12mornings"),
       "s06": (f"{mdir}/A Hand In The Dark - Underbelly & Ty Mayer.mp3", 0.0, 0, "analyst_handinthedark")}
music = []
for g in segs:
    a, b = g["start"], g["end"]
    hard_out = g.get("tail", 1.0) < 0.5          # segments that must stop dead (silences / cuts)
    fo = 0.12 if hard_out else 1.6
    end = b if hard_out else b + 1.2             # overlap → crossfade into next scene
    if g["id"] in LIB:
        f, off, trim, lab = LIB[g["id"]]
        music.append({"file": f, "start": a, "end": end, "src_offset": off, "fade_in": 1.5,
                      "fade_out": fo, "trim_db": trim, "label": lab})
        continue
    music.append({"file": f"{score_dir}/score_{g['id']}_{g['mood']}.wav", "start": a, "end": end,
                  "src_offset": 0.0, "fade_in": 0.05 if a == 0 else 1.2, "fade_out": fo,
                  # phone check v1: bright piano moods sit in the voice band → −3 dB
                  "trim_db": -1.0 if g["mood"] in ("climax", "climax_build", "military") else -3.0 if g["mood"] in ("wonder", "payoff", "reflective", "outro_theme", "memorial") else 0,
                  "label": f"{g['id']}_{g['mood']}"})

ambience = [
    {"file": f"{adir}/amb_wind_desert_loop_long.wav", "start": ch_start["02_sight"], "end": L[19] + 8, "lufs": -40, "fade": 2.0},
    {"file": f"{adir}/amb_night_crickets_loop_long.wav", "start": ch_start["03_sound"] - 0.4, "end": ch_start["04_signal"], "lufs": -36, "fade": 1.5},
    {"file": f"{adir}/amb_projector_loop_long.wav", "start": ch_start["07_legacy"], "end": L[88], "lufs": -40, "fade": 1.5},
]
PEAK = [("whoosh", -15), ("riser", -17), ("reverse", -16), ("impact", -10), ("stamp", -12),
        ("paper", -17), ("page", -16), ("typewriter", -17), ("quill", -19), ("heartbeat", -14),
        ("bell", -14), ("carriage", -16)]
sfx = []
for s in shots:
    m = re.match(r"^([a-z_0-9]+)", s["sfx"])
    if not m or s["sfx"] == "-" or m[1].startswith(("amb_", "drone")):
        continue
    name = m[1]
    kind = next((k for k, _ in PEAK if name.startswith(k)), "other")
    at = s["start"]
    if name.startswith("riser"):
        at = max(0.0, s["end"] - float(name.split("_")[1].rstrip("s")))
    sfx.append({"file": f"{sdir}/{name}.wav", "at": round(at, 3), "kind": kind,
                "peak_db": dict(PEAK).get(kind, -16), "label": s["shot_id"]})

plan = {"vo": vo, "out_dir": mix_out, "bed_lufs": -27, "duck_db": 9, "gap_min_s": 0.8, "tail_s": TAIL,
        "vo_lufs": -16.0, "music": music, "ambience": ambience, "sfx": sfx,
        "silences": [{"at": round(L[59], 3), "dur": 0.5}, {"at": round(L[77], 3), "dur": 1.0}],
        "target_lufs": -14, "true_peak": -1.5}
json.dump(plan, open(out_json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"music {len(music)} · amb {len(ambience)} · sfx {len(sfx)} · L59 {L[59]:.2f} · L77 {L[77]:.2f}")
