"""E4 review mix v1: VO v2.2 (voice-03, unchanged speed) + 1.7 s title gap at 80.5 s, score_forge cues, room tone.
Usage: /tmp/venv/bin/python build_mix_E4.py  → writes /tmp/e4s/mix/VO_edit_v1.wav + mix_plan_E4_v1.json (here)
then:  FFMPEG=/tmp/ffmpeg /tmp/venv/bin/python scripts/mix_doc.py episode/E4_WHAT_THE_SAND_KEEPS/edit/mix_plan_E4_v1.json"""
import json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
FF = os.environ.get("FFMPEG", "/tmp/ffmpeg")
VO = os.path.join(HERE, "..", "vo", "E4_VO_FULL_v2.2_voice03.mp3")
OUT = "/tmp/e4s/mix"; os.makedirs(OUT, exist_ok=True)
CUT, GAP = 80.5, 1.7  # cut sits inside the 80.15–81.24 s pause between L10 and L11 (silencedetect −40 dB)
vo_edit = os.path.join(OUT, "VO_edit_v1.wav")
subprocess.run([FF, "-v", "error", "-y", "-i", VO, "-filter_complex",
    f"[0]atrim=0:{CUT},asetpts=N/SR/TB[a];[0]atrim={CUT},asetpts=N/SR/TB[b];"
    f"anullsrc=r=44100:cl=mono,atrim=0:{GAP}[g];[a][g][b]concat=n=3:v=0:a=1,aresample=48000[o]",
    "-map", "[o]", "-c:a", "pcm_s24le", vo_edit], check=True)
score = json.load(open(os.path.join(HERE, "score_plan_E4_v1.json"), encoding="utf-8"))
music = []
for s in score["segments"]:
    music.append({"file": f"{score['out_dir']}/score_{s['id']}_{s['mood']}.wav", "start": s["start"],
                  "end": round(s["end"] + 0.5, 2), "src_offset": 0.0, "fade_in": 0.05 if s["id"] == "s03" else 0.6,
                  "fade_out": 2.5 if s["id"] == "s15" else 0.6, "trim_db": {"s07": -1.5, "s05": -1.0, "s13": -0.5}.get(s["id"], 0.0),
                  "label": f"{s['id']} {s['mood']} — {s['scene']}"})
plan = {"vo": vo_edit, "out_dir": OUT, "vo_lufs": -16.0, "bed_lufs": -28, "duck_db": 8, "gap_min_s": 0.8, "tail_s": 4.6,
        "music": music, "ambience": [], "sfx": [], "silences": [],
        "room_tone": {"lufs": -46.0, "seed": 4}, "master": "limiter", "target_lufs": -14.0, "limit_dbtp": -1.5}
json.dump(plan, open(os.path.join(HERE, "mix_plan_E4_v1.json"), "w"), ensure_ascii=False, indent=1)
print("ok", vo_edit)
