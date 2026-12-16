# DIRECTOR_PASS — the finishing pass, picture + sound (Riwaq house skill)

> ⚠️ **PROVISIONAL (owner, 2026-12-15 ~16:20).** Not a fixed standard for future episodes until the owner has watched E3 v3 in full and approved the result. Rules here may change with that verdict.

> Written 2026-12-15 after the owner's notes on E3 Rough Cut v2: «المزيكا ممتازة… الـSFX محتاجة حس مخرج…
> السكتات كمان… الدايرة الحمرا ملهاش معنى… سرّع إيقاع المونتاج». Sources: pro post-production practice
> (dialogue-first mixing, documentary sound design, annotation conventions) and the opendubstage
> Apache-2.0 skill notes (`skills/` — mix levels, silence, spot rules), adapted to Riwaq's −14 LUFS YouTube master.
> Applies to every episode from E3 on, **after** the rough cut is approved and **before** the final render.
> The pass ends with a written `phase3/DIRECTOR_QC_<EP>.md` (template in §7), and the cut doesn't ship until every row in it is ✅.

---

## 0. The test, before anything else

For every sound, mark, cut or pause, answer: **"Why is it there, and what does the viewer learn or feel because of it?"**
If the answer is "decoration", "so it isn't empty" or "the template had one", **remove it.**
Restraint is the premium look: fewer, better-placed events read as authorship, and a lot of events reads as a template.

Priority, always: **voice > picture facts > SFX > ambience > music.** Nothing competes with the narrator's words.

---

## 1. Rhythm (picture)

| Rule | Value |
|---|---|
| Mean shot length (13–15 min essay doc) | **2.6–3.0 s** (Rough Cut v2 was 3.51 s and read as slow) |
| No static frame | > 5 s (everything moves: drift, push, settle) |
| Cuts per line | follow the sentence: a new idea = a cut; a list = one cut per item |
| Shortest shot | ≥ 1.6 s for an image, ≥ 1.2 s for a graphic beat (anything shorter reads as a flash) |
| Where to hold | over held silences, the key finding and the ending — **the picture slows exactly where the sound stops** |
| Technique cap | no technique > 25 % of screen time |

**Non-FX ways to speed a cut without new assets:**
1. **Cut-in.** Same still, tighter frame on a subject that the VO names (a hand, the switch row, the speaker), with a slow creep. Subject points come from a per-image table (`phase3/subject_points_<EP>.json`), read off a 10×10 grid sheet. **Never frame a face. Never cut in on low-res stock.**
2. **Pull-out reveal.** Start tight on a detail and widen to the room on the line that says "the room / the arrangement / the story".
3. **Second image.** Where a line sits on one long graphic, cut to a different on-topic still for the second clause.
4. Never two cut-ins of the same image back to back. At most one cut-in per parent shot.

Tooling: `phase3/director_pass_v3.py` (rhythm pass, idempotent; tagged rows), then `scene_map_build.py` and `check_e3_density.py`.

---

## 2. Annotation: when a mark is allowed

The v2 failure was a red freehand circle around empty wall (02:25) and generic hand notes floating over figures. Marks are **information, not decoration.**

A mark (circle, underline, arrow, label) is allowed only when **all** of these hold:
1. **It sits on a real detail** that exists in the frame: a word on a page, a switch, a number. Check it on the grid sheet; never use default coordinates.
2. **The VO names that detail at that moment.** The mark draws *on the spoken word* (±0.2 s), not at the start of the shot.
3. **The label is 2–6 words, sits beside the detail, never over a person,** and does not repeat the narration verbatim.
4. **One accent colour** (seal red ≤ 3 % of the frame), and **one mark per shot.**
5. **The source is sharp enough** to show the detail. On an AI reconstruction with no legible content, **cut in instead of marking.**

**Otherwise use another device:**

| Situation | Use instead |
|---|---|
| The VO names an object in the picture | **cut-in** to it (no mark) |
| A number or phrase worth remembering | **KT card on a photo bed**, words on a plate with no figure behind them |
| A comparison | **CompareCards** with notes on paper slips (ink on parchment, legible on any ground) |
| A process | a steps card with the step isolated (`mode=only`) |

Text on a photo bed: choose a bed with **no person in the middle third** (switch macro, empty room, object). Text never sits over a figure.

---

## 3. Silence: a designed event, not an absence

Silence is the strongest tool in a documentary mix, and so it is rationed.

| Kind | What drops | Duration | Use |
|---|---|---|---|
| **breath** | music −6 dB, nothing else | 0.5–0.8 s | a time jump, a turn of the argument |
| **beat** | music + ambience + spots out; **room tone stays** | 0.8–1.2 s | just before a reveal or a number |
| **held** | everything except the room-tone floor | 1.2–1.6 s | **≤ 2 per film**: the central finding, and the line that should sit |

- **Placement.** The VO pause is cut to the target length (`build_vo.py` SILENCE_PLAN), and the mix reads the same `silence_plan.json`, so picture, voice and bed agree to the frame.
- **Exit and return.** Music exits on an eased curve (0.18 s; 0.35 s into a held silence). It returns over **4–8 frames**, never above the previous level. If a score accent or a transition hit lands on the reveal, it returns in **1 frame**: the hit *is* the return.
- **Never digital black.** A continuous **room-tone floor** sits under everything: band-limited pink noise, 60 Hz–2.5 kHz, about 30 dB under the VO. No span below −60 dBFS for more than 3 s.
- **More than 2 s reads as a dropout.** No designed silence goes over 1.6 s.
- **The picture holds** during held silences (no cut inside them), and it cuts on the return.

---

## 4. SFX: tiers, placement, fades

Peaks are in dBFS before the master, with the VO normalised to −16 LUFS. The master adds about +2 dB.

| Tier | Peak | Fade in / out | Rule | E3 examples |
|---|---|---|---|---|
| **HERO** | −10 | 0 / 0.35 s | ≤ 1 per 3 min; ducks the ambience −4 dB for 0.6 s; designed around the VO | step ④ switch; «ولا مرةً واحدة»; «ثم قالوا: لا»; «كذبة؟ لا» |
| **SPOT** | −17 | 0.01 / 0.30 | visible source; ≥ 5 s apart; same class ≥ 30 s; ≤ 4/min | tape start, split-flap settle, lamp relay |
| **TENSION** | −21 | **0.40** / 0.80 | a swell, never a hit; only on a dark turn | learner falls silent; missing tapes |
| **TEXTURE** | −25 | 0.08 / 0.40 | Foley for a visible action (print lands, page, typing); ≥ 3 s from any sound; same class ≥ 12 s | prints dealt, typewriter on dates |
| **TRANSITION** | −18 | 0 / 0.25 | only on a visible tape splice; sits exactly on the cut | splice cuts |
| **SEQUENCE** | declared | — | a deliberate rhythmic device, exempt from spacing, levels rising | protest ladder 75 → 150 → 285 V at −21/−18/−15, then the swell |

- **Placement.** Sync each sound to the *visible event* (print lands ≈ +0.55 s; split-flap settles at the last tile). The default is **cut +0.8 s**, never within 0.4 s of a cut (except transitions).
- **No SFX in the 0.5 s before a VO onset.** Move it earlier if that still clears the cut by 0.4 s; otherwise drop it. Hero sounds are designed around the onset.
- **Banned:** whooshes, risers, stingers, reverse swells, stamps with no stamp on screen, screams or any human voice (E3 ethics), and re-enacted pain.
- **One event = one sound.** Two sounds on one cut cancel each other.
- **Ambience** sits at −38 to −42 LUFS, enters and leaves on 1.2 s fades, and never runs across a chapter boundary.
- Every drop is logged with its reason in `mix_plan.json → dropped_sfx`. The director decisions live in a `DECIDE` table, with each reason in a comment.

---

## 5. Levels and master (YouTube −14)

| Layer | Target |
|---|---|
| VO | −16 LUFS pre-master → about −14 in the final |
| Music bed under VO | −27 LUFS (owner-approved E3 v2 level, **do not change**); +8 dB in VO gaps; 3 kHz dip −3.5 dB |
| Music in gaps | never fade up from nothing in the 2 s before a first word |
| Ambience | −38 to −42 LUFS |
| Room tone | −46 LUFS (pre-master) |
| Effects stem | never louder than VO −2 LU over any 3 s window |
| **Master** | **one gain stage + `alimiter` at −2 dBTP** (attack 5 ms, release 50 ms, `level=false`). **No loudnorm or dynaudnorm on the bus.** Target WAV −13.8 LUFS (AAC costs about 0.1 LU and adds 0.3–0.5 dB TP) |

`mix_doc.py` keys: `"master": "limiter"`, `"limit_dbtp": -2`, `"room_tone": {"lufs": -46}`, typed `silences[].kind`, `sfx[].fade_in/fade_out/duck_amb_db`, `ret_frames`.

---

## 6. Audio repairs (re-voice)

- A changed line is re-voiced **with the same registered voice** and spliced at the line's natural pause (`build_vo.py` REPLACE).
- Check that the splice's loudness is within ±1 LU of its neighbours, and that the edges are click-free (a 5 ms fade, zero-cross).
- Re-time everything downstream from the cue map (`retime_v3.py`), never by hand.

---

## 7. DIRECTOR_QC template (`phase3/DIRECTOR_QC_<EP>.md`)

| # | Check | Pass rule |
|---|---|---|
| P1 | Mean shot length | 2.6–3.0 s; none < 1.2 s unintended |
| P2 | Density | focus move ≤ 20 s apart · card ≤ 40 s apart · ≥ 8 img/min · no technique > 25 % |
| P3 | Marks | every mark passes §2, or there are none |
| P4 | Text over people | none |
| P5 | Frozen frames (pacing_qc) | 0 outside the end screen |
| A1 | Integrated loudness | −14 ± 0.5 LUFS (final AAC) |
| A2 | True peak | ≤ −1.0 dBTP after AAC |
| A3 | Bed under VO, 30-s windows | −31.5 to −23.5 LUFS |
| A4 | SFX audit | every sound has a tier and a reason; 0 whooshes/risers; 0 sounds in the 0.5 s before an onset |
| A5 | Silences | ≤ 2 held; no span < −60 dBFS for > 3 s; no dropout > 2 s |
| A6 | Splices | ±1 LU, no click |
| E1 | Ethics and facts | the episode-specific never-show list and fact rules |
| D1 | Delivery | uploaded + inventory with every link (SKILL §11) |
