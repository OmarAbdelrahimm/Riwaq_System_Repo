#!/usr/bin/env python3
"""E3 mix plan v4 (premium review, 2026-12-15; v3 copy frozen in v3_snapshot/) — was: v3 (director pass): VO + scene-level score (unchanged levels; owner: «المزيكا ممتازة»)
+ tiered, placed, faded SFX + typed silences + room-tone floor, all from scene_map.json + phase1/silence_plan.json.

Rules applied here (docs/skills/riwaq-documentary/DIRECTOR_PASS.md §3–§5):
  * every SFX has a reason and a visible source (or is a designed beat); no whooshes, risers or stingers
  * tiers (peak dBFS before master, VO at −16 LUFS): HERO −10 · SPOT −17 · TEXTURE −25 · TENSION swell −21
    each tier has its own fade-in/out (a hero hits clean; a texture breathes in; a swell is faded in over 0.4 s)
  * placement: synced to the on-screen event of the shot (≥ cut + 0.4 s, ≤ next cut − 0.4 s), default cut + 0.8 s
  * no SFX in the 0.5 s before a VO onset (texture/spot: moved earlier or dropped; hero is designed around it)
  * spots: ≥ 5 s apart, same class ≥ 30 s, ≤ 4 per minute · textures: ≥ 3 s from any sound, same class ≥ 12 s
    (declared SEQUENCES excepted)
  * typed silences from silence_plan.json (breath / beat / held), eased return; held = room tone only
  * master: one gain stage + limiter at −2 dBTP (no loudnorm on the bus)

Usage (repo root):
  /tmp/venv/bin/python scripts/sfx_forge.py    public/projects/THE_OBEDIENCE_TAPES/sfx
  /tmp/venv/bin/python scripts/sfx_forge_e3.py public/projects/THE_OBEDIENCE_TAPES/sfx
  /tmp/venv/bin/python scripts/score_forge.py  episode/THE_OBEDIENCE_TAPES/phase3/score_plan_E3.json
  /tmp/venv/bin/python episode/THE_OBEDIENCE_TAPES/phase3/build_mix_plan_E3.py
  FFMPEG=/tmp/ffmpeg /tmp/venv/bin/python scripts/mix_doc.py episode/THE_OBEDIENCE_TAPES/phase3/mix_plan_E3.json
  # mux: -itsoffset -0.021333 (AAC priming) + apad -t <picture length>
Owner rules: no chapter-level music (scene-level segments only); the end screen is music only; no screams/voices in SFX.
"""
import json
import os
import re

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP))
SFX = os.path.join(ROOT, "public/projects/THE_OBEDIENCE_TAPES/sfx")
VO = os.path.join(ROOT, "public/projects/THE_OBEDIENCE_TAPES/vo/E3_VO_MASTER.mp3")
# v4.1: L52's calmer take moves E3-184 just past the ±30 s window, so the greedy pass would keep its tape-start (under
# L52's words) and drop E3-194's room drop on «وحين صمت المتعلّم تمامًا». Keep the reviewed v4 SFX set instead.
MUTE = {"E3-184": "v4.1: keep the v4 SFX set (E3-194 room drop on «صمت المتعلّم» outranks a tape-start under L52)"}
OUT_DIR = os.environ.get("E3_MIX_OUT", "/tmp/e3/mix_v42")  # v4.2; never overwrite older stems (mix_v3, mix_v4, mix_v41)
SIL = json.load(open(os.path.join(EP, "phase1", "silence_plan.json"), encoding="utf-8"))
VO_END = SIL["vo_end"]
PICTURE_END = round(VO_END + 15, 3)
shots = json.load(open(os.path.join(EP, "phase2", "scene_map.json"), encoding="utf-8"))
cues = json.load(open(os.path.join(EP, "phase1", "cue_sheet.json"), encoding="utf-8"))
SCORE = json.load(open(os.path.join(HERE, "score_plan_E3.json"), encoding="utf-8"))

# ── tiers ──
TIER = {  # tier → (peak dBFS, fade_in s, fade_out s, priority)
    "hero": (-10, 0.0, 0.35, 0), "spot": (-17, 0.01, 0.30, 1), "tension": (-21, 0.40, 0.80, 1), "texture": (-25, 0.08, 0.40, 2),
    "transition": (-18, 0.0, 0.25, 1),
}
CLASS = {  # name prefix → (class, default tier)
    "switch_click": ("switch", "spot"), "relay_clunk": ("switch", "spot"), "impact": ("impact", "spot"),
    "tape_start": ("tape", "spot"), "tape_stop": ("tape", "spot"), "headphones_on": ("headphones", "spot"),
    "splice_cut": ("splice", "transition"), "room_drop": ("tension", "tension"),
    "paper": ("paper", "texture"), "page_flip": ("page", "texture"), "typewriter": ("type", "texture"), "quill": ("pen", "texture"),
}
# v4 sync overrides (absolute v4 seconds, measured on the VO envelope): the sound sits where the word/event is
AT = {"E3-174": 497.65,   # step ④: in the comma pause «الخطوة الرابعة، | الصعقة» (was 497.369, inside «الرابعة»)
      "E3-175": 501.95}   # «ولا مرةً واحدة.» ends 501.91 → the hit closes the phrase and opens the 1.4 s held silence (was 501.444, mid-word)
CUT_SFX = ("whoosh", "riser", "reverse_swell", "stamp")  # stingers + stamps with no visible stamp: removed
# director decisions per shot (shot_id → tier or None = drop). Reason in the comment = the test "why is it there?"
DECIDE = {
    "E3-014": None,          # question to the viewer: the question is enough, a hit makes it a quiz show
    "E3-055": None,          # same — «حتى ضدّ ضميره؟» lands on the voice
    "E3-077": "spot",        # XXX: the last two switches — a dry click, not a boom
    "E3-096": None,          # «ليس لديك خيارٌ آخر»: the climax score carries it; a hit would cheapen the prod
    # E3-174: v4 → declared SEQUENCE (quiet dry switch in the comma pause), see SEQUENCE + AT
    "E3-175": "hero",        # «ولا مرةً واحدة» — the one hero impact, then the held silence
    "E3-202": "hero",        # «ثم قالوا: لا.» — the refusers' no
    "E3-239": None,          # Eichmann's conviction: the silence is the comment
    "E3-254": None,          # v4: «كذبة؟ لا» — the 0.8 s beat + the red «لا» on the spoken word are the emphasis; a hit 2.5 s early stacked a third
    "E3-104": None,          # loupe over switches 40 s after the ladder — redundant
    "E3-281": None,          # comment prompt: no pen on screen
    "E3-027": None, "E3-177": None,   # tension swells too close to a hero / a held silence
    "E3-106": None,          # v4: versions card has no mechanical event — no sound without a visible source
    "E3-179": "spot",        # split-flap ٪٤٨٫٤ settles: a dry mechanical hit (visible source)
}
# declared sequences: the protest ladder (one click per protest step, rising) — exempt from spacing/class rules
SEQUENCE = {"E3-174": -19, "E3-087": -21, "E3-089": -18, "E3-090": -15, "E3-091": None,
            "E3-179": -19}  # + ٪٤٨٫٤ split-flap settling: the finding's number gets its dry click, quieter than ٪٦٥  # E3-091 → tension swell (learner falls silent)
AMB_LUFS = {"fluorescent_hum_loop": -40, "courtroom_tone_loop": -38, "reel_spin_loop": -42, "stopwatch_tick_loop": -39,
            "drone_tension_low": -36}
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


def event_offset(s):
    """when the visible event happens inside the shot (s after the cut)."""
    v = s["visual"]
    k = (re.match(r"^\[(\w+)", v) or [None, ""])[1]
    if k in ("deal", "prints", "lift"):
        return 0.55
    if k in ("section", "tl", "quote", "ad", "book"):
        return 0.5
    if k == "stat":
        m = re.search(r"v=([^\]\s]+)", v)
        n = len(m.group(1).replace(".", "")) if m else 3
        return 0.2 + 0.5 + (n - 1) * 0.22  # BigStat: last tile settles
    if k == "splice" or "splice" in v.split("]")[0]:
        return 0.0
    return 0.8


# VO onsets (a cue that starts after ≥ 0.25 s of silence)
onsets = [c["start"] for i, c in enumerate(cues) if i == 0 or c["start"] - cues[i - 1]["end"] >= 0.25]


def near_onset(t):
    return next((o for o in onsets if o - 0.5 <= t < o), None)


plan = {"vo": VO, "out_dir": OUT_DIR, "bed_lufs": -27, "duck_db": 8, "gap_min_s": 0.8,  # music: unchanged (owner)
        "music": [], "ambience": [], "sfx": [], "silences": [], "target_lufs": -13.8, "true_peak": -1.7,
        "master": "limiter", "limit_dbtp": -2.0, "room_tone": {"lufs": -46, "seed": 3}, "ret_frames": 6,
        "tail_s": round(PICTURE_END - VO_END, 3)}
cands, dropped = [], []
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
    sid = s["shot_id"]
    if name.startswith(CUT_SFX):
        dropped.append((sid, name, "no stingers/whooshes/risers; no visible stamp"))
        continue
    cls, tier = next(((c, t) for pre, (c, t) in CLASS.items() if name.startswith(pre)), ("misc", "texture"))
    seq = sid in SEQUENCE
    if sid in DECIDE:
        if DECIDE[sid] is None:
            dropped.append((sid, name, "director: no reason to be there"))
            continue
        tier = DECIDE[sid]
    peak, fi, fo, prio = TIER[tier]
    if seq:
        if SEQUENCE[sid] is None:
            tier, (peak, fi, fo, prio) = "tension", TIER["tension"]
        else:
            peak = SEQUENCE[sid]
        prio = 0
    if sid in MUTE:
        dropped.append((sid, name, MUTE[sid]))
        continue
    off = event_offset(s)
    lo, hi = s["start"] + (0.0 if tier == "transition" else 0.4), s["end"] - 0.4
    at = s["start"] + off if tier == "transition" else min(max(s["start"] + off, lo), max(lo, hi))
    if sid in AT:
        at = AT[sid]
    o = near_onset(at)
    if o is not None and tier not in ("hero", "transition") and not seq:
        earlier = o - 0.55
        if earlier >= lo:
            at = earlier
        else:
            dropped.append((sid, name, f"lands {o - at:.2f}s before a VO onset"))
            continue
    cands.append({"file": os.path.join(SFX, name + ".wav"), "at": round(at, 3), "kind": cls, "tier": tier, "peak_db": peak,
                  "fade_in": fi, "fade_out": fo, "lead_ms": 0, "label": sid, "prio": prio, "seq": seq,
                  **({"duck_amb_db": 4} if tier == "hero" else {})})

# spacing: hero/sequence first, then spots, then textures (greedy)
kept = []
for c in sorted(cands, key=lambda c: (c["prio"], c["at"])):
    if c["tier"] == "texture":  # Foley texture (prints landing, pages, type): quieter rules — it sits under the room
        if any(abs(c["at"] - k["at"]) < 3.0 for k in kept) or any(k["kind"] == c["kind"] and abs(c["at"] - k["at"]) < 12.0 for k in kept):
            dropped.append((c["label"], os.path.basename(c["file"]), "texture: < 3 s from a sound / same class < 12 s"))
            continue
    elif not c["seq"] and c["tier"] != "hero":
        spots = [k for k in kept if k["tier"] != "texture"]
        if any(abs(c["at"] - k["at"]) < 5.0 for k in spots):
            dropped.append((c["label"], os.path.basename(c["file"]), "< 5 s from another spot"))
            continue
        if any(k["kind"] == c["kind"] and abs(c["at"] - k["at"]) < 30.0 and not k["seq"] for k in spots):
            dropped.append((c["label"], os.path.basename(c["file"]), "same class < 30 s"))
            continue
        if sum(1 for k in spots if abs(c["at"] - k["at"]) < 30.0) >= 3:  # ≤ 4 in any 60 s window (±30 s → 2 others)
            dropped.append((c["label"], os.path.basename(c["file"]), "> 4 per minute"))
            continue
    kept.append(c)
kept.sort(key=lambda c: c["at"])
for c in kept:
    c.pop("prio"), c.pop("seq")
plan["sfx"] = kept

# typed silences: return fast (1 frame) when a score accent / transition hit lands on the reveal
accents = [a for s in SCORE["segments"] for a in s.get("accents", [])]
for s in SIL["silences"]:
    e = {"at": s["at"], "dur": s["dur"], "kind": s["kind"], "label": f"L{s['line']} {s['kind']} — {s['why']}"}
    if any(abs(a - s["at"]) < 0.25 for a in accents) or any(abs(c["at"] - s["at"]) < 0.15 and c["tier"] in ("hero", "transition") for c in kept):
        e["ret_frames"] = 1
    plan["silences"].append(e)

# scene-level score (levels untouched from v2 — owner approved)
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
o = next(c for c in plan["music"] if "outro_theme" in c["label"])
end_screen = dict(o, start=VO_END, src_offset=round(VO_END - o["start"], 3), fade_in=0.25, trim_db=2.5,
                  label=o["label"] + " [end screen lift]")
o.update(end=VO_END + 0.25, fade_out=0.25)
plan["music"].append(end_screen)
plan["note"] = ("E3 v4.1 PREMIUM REVIEW MIX — VO voice-03 (L30 + L52 + L55 + L74 re-voiced) + original scene-level score + tiered forged SFX + typed "
                "silences + room tone. −14 LUFS (WAV −13.8 → AAC ≈ −14) / limiter −2 dBTP / 48 kHz. 100 % original audio.")
plan["dropped_sfx"] = [{"shot": a, "sfx": b, "why": c} for a, b, c in sorted(dropped)]
dst = os.path.join(HERE, "mix_plan_E3.json")
json.dump(plan, open(dst, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
tiers = {}
for c in kept:
    tiers[c["tier"]] = tiers.get(c["tier"], 0) + 1
print(f"plan → {dst}: {len(plan['music'])} music cues, {len(kept)} sfx {tiers}, dropped {len(dropped)}, "
      f"{len(plan['ambience'])} ambience, {len(plan['silences'])} silences")
