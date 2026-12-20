#!/usr/bin/env python3
"""E1 rough-cut mix plan: scene_map.json + music_plan → mix_plan.json for scripts/mix_doc.py.

Music is placed per chapter (boundaries = first cue of the chapter, VO stem offsets),
with the special moves from the Scene Map:
  * Ch5: music out 0.5 s before «سيقصفك» (L59) → impact; memorial (L59–L62) on drone only;
    Sinister back, low, from L63.
  * 06a → 06b: 1.0 s full silence before the reveal hit (impact_soft_low on L77).
  * Ch7: Humoresque until L94, then the opening theme (Sinister Cathedral) reprises to the end.
  * Ch3: no melody, drone_tension_low + night crickets.
SFX: one per shot, at the shot start. Whooshes lead the cut by 15 ms.

Usage: python build_mix_plan.py SCENE_MAP_JSON VO_WAV MUSIC_DIR SFX_DIR AMB_DIR OUT_JSON MIX_OUT_DIR
"""
import json
import re
import sys

scene_map, vo, mdir, sdir, adir, out_json, mix_out = sys.argv[1:8]
shots = json.load(open(scene_map, encoding="utf-8"))
END = 872.667
TAIL = 4.0

ch_start = {}
line_start = {}
for s in shots:
    ch_start.setdefault(s["chapter"], s["start"])
    line_start.setdefault(s["script_line"], s["start"])
order = list(ch_start)
ch_end = {c: (ch_start[order[i + 1]] if i + 1 < len(order) else END + TAIL) for i, c in enumerate(order)}

M = {
    "cath": f"{mdir}/Sinister Cathedral - Asher Fulero.mp3",
    "dark": f"{mdir}/Dark Tranquility - Anno Domini Beats.mp3",
    "hand": f"{mdir}/A Hand In The Dark - Underbelly & Ty Mayer.mp3",
    "astro": f"{mdir}/Medieval Astrology - Underbelly & Ty Mayer.mp3",
    "sin": f"{mdir}/Sinister - Anno Domini Beats.mp3",
    "war": f"{mdir}/Warzone - Anno Domini Beats.mp3",
    "morn": f"{mdir}/12 Mornings - Audionautix.mp3",
    "hum": f"{mdir}/Humoresque - half.cool.mp3",
}


def cue(key, a, b, off=0.0, fi=0.3, fo=2.0, trim=0.0, label=""):
    return {"file": M[key], "start": round(a, 3), "end": round(b, 3), "src_offset": off,
            "fade_in": fi, "fade_out": fo, "trim_db": trim, "label": label}


L = line_start
music = [
    cue("cath", 0.0, ch_end["00_hook"] + 0.6, 0.0, 0.05, 1.2, 0, "hook_theme"),
    cue("dark", ch_start["01_illusion_army"] - 0.4, ch_end["01_illusion_army"] + 0.6, 36.0, 1.5, 1.5, -1, "ch1_reflective"),
    cue("hand", ch_start["02_sight"] - 0.4, ch_end["02_sight"] + 0.4, 0.0, 1.0, 2.5, 0, "ch2_investigation"),
    cue("astro", ch_start["04_signal"] - 0.2, ch_end["04_signal"] + 0.6, 0.0, 1.0, 1.5, -1, "ch4_signal"),
    cue("sin", ch_start["05_price"] - 0.2, L[59] - 0.5, 0.0, 1.0, 0.25, -1, "ch5_threat"),
    cue("sin", L[63], ch_end["05_price"] + 0.4, 40.0, 1.5, 1.5, -4, "ch5_return_low"),
    cue("war", ch_start["06a_viersen"] - 0.2, ch_end["06a_viersen"] - 1.0, 0.0, 1.0, 0.15, -3, "ch6a_climax"),
    cue("morn", L[77] + 1.2, ch_end["06b_viersen_reveal"] + 0.6, 0.0, 2.5, 2.0, 0, "ch6b_resolution"),
    cue("hum", ch_start["07_legacy"] - 0.2, L[94] + 1.5, 0.0, 1.5, 2.5, 0, "ch7_epilogue"),
    cue("cath", L[94], END + TAIL, 0.0, 2.5, 3.5, -2, "outro_theme_reprise"),
]

ambience = [
    {"file": f"{adir}/amb_wind_desert_loop_long.wav", "start": ch_start["02_sight"], "end": L[19] + 8, "lufs": -40, "fade": 2.0},
    {"file": f"{adir}/amb_night_crickets_loop_long.wav", "start": ch_start["03_sound"] - 0.4, "end": ch_end["03_sound"], "lufs": -36, "fade": 1.5},
    {"file": f"{adir}/drone_tension_low_long.wav", "start": ch_start["03_sound"] - 0.4, "end": ch_end["03_sound"] + 0.5, "lufs": -33, "fade": 2.0},
    {"file": f"{adir}/drone_tension_low_long.wav", "start": L[59] + 0.6, "end": L[63] + 1.0, "lufs": -34, "fade": 1.5},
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
    pk = dict(PEAK).get(kind, -16)
    at = s["start"]
    if name.startswith("riser"):  # risers END on the cut that follows the shot start
        dur = float(name.split("_")[1].rstrip("s"))
        at = max(0.0, s["end"] - dur)
    sfx.append({"file": f"{sdir}/{name}.wav", "at": round(at, 3), "kind": "whoosh" if kind == "whoosh" else kind,
                "peak_db": pk, "label": s["shot_id"]})

plan = {
    "vo": vo, "out_dir": mix_out, "bed_lufs": -27, "duck_db": 9, "gap_min_s": 0.8, "tail_s": TAIL,
    "vo_lufs": -16.0, "music": music, "ambience": ambience, "sfx": sfx,
    "silences": [{"at": round(L[59], 3), "dur": 0.5}, {"at": round(L[77], 3), "dur": 1.0}],
    "target_lufs": -14, "true_peak": -1.5,
}
json.dump(plan, open(out_json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"music {len(music)} · ambience {len(ambience)} · sfx {len(sfx)} · L59 {L[59]:.2f} · L77 {L[77]:.2f} · L94 {L[94]:.2f}")
