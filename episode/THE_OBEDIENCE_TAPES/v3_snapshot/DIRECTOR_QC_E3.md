# DIRECTOR QC — E3 «ماذا تقول الأشرطة؟» — Review cut v3 (NOT approved final)

> **Status (owner, 2026-12-15 ~16:20).** v3 is a **review cut** until the owner has watched the whole video and given a verdict. This report is my self-check, not an approval.

> **When.** 2026-12-15, after the owner's notes on Rough Cut v2.
> **Method.** `docs/skills/riwaq-documentary/DIRECTOR_PASS.md`, §7 template.
> **Rule.** Every row must be ✅ before delivery. A ⚠️ row is a documented, deliberate exception with its reason.

## 1. The owner's notes, and what I did with each

| Owner note (v2) | Diagnosis | v3 fix | Evidence |
|---|---|---|---|
| «المزيكا ممتازة» (the music is excellent) | — | **Levels unchanged.** Bed −27 under the VO, +8 in gaps, 3 kHz dip. Only the timing moved to the new VO clock (`retime_v3.py`). | Bed under the VO, 28 windows of 30 s: −26.2 to −28.5 LUFS |
| SFX need a director's ear | 107 sounds, peaks flat by type, all on the cut. Whooshes and risers. 8 «impact» hits on text cards. | **50 sounds in 5 tiers** (HERO −10 / SPOT −17 / TENSION −21 with a 0.4 s fade-in / TEXTURE −25 / TRANSITION −18). Each is synced to its visible event (≥ 0.4 s after the cut). None in the 0.5 s before a VO word. **29 dropped, each with a written reason.** | `mix_plan_E3.json → sfx[] / dropped_sfx[]` |
| Silences need the same feel | 6 identical 0.8 s holes; the music returned abruptly and the ambience went to zero | **14 typed silences** (8 breath, 6 beat, 2 held), placed to the frame from `silence_plan.json`. Eased exit, return over 6 frames (1 frame when a hit lands on the reveal). A room-tone floor stays under everything. | A5 below |
| The 02:25 red circle means nothing | The circle at (880,520) on R10 surrounded empty space. **The 32 HL rows used default coordinates** that were not tied to anything in the image. | **All 32 marks removed.** 22 → cut-ins to a real subject (from `subject_points_E3.json`), 9 → KT cards on a photo bed with no person behind the text, 1 → a cut-in to the speaker. **0 freehand marks in the final.** | P3 / P4 |
| «سرّع إيقاع المونتاج» (speed up the editing rhythm; the VO stays 13:46) | Mean shot 3.51 s | **284 shots (+49), mean 2.91 s** (−17 %), no FX added. Cut-ins + 5 second images on long graphic lines. The picture still holds on the held silences and the ending. | P1 |
| Redo whatever needs redoing | C06: «قبل التجربة سأل أطباء نفسيين» mixed two different predictions | **L30 re-voiced with the same voice:** «وحين وُصِفت التجربةُ لأطباءَ نفسيين، وسُئلوا…». Spliced at −20.0 LUFS against neighbours at −19.1 and −19.7, with no click. | A6 |
| — | Compare notes were hard to read on a busy photo | Notes now sit on a paper slip, ink on parchment (`CompareCards slip`) | stills in REVIEW_v3 |
| — | «٪٦٠+»: a plus sign in a split-flap that reads backwards in RTL | «٪٦٠» + the label «أو أكثر — بعد صمت المتعلّم» | still f16821 |

## 2. Checks

| # | Check | Result | |
|---|---|---|---|
| P1 | Mean shot length | **2.91 s** (target 2.6–3.0); max 4.89 s; 3 shots < 1.6 s (E3-013 board sweep 1.37, E3-026 title splice 1.13, E3-095 coat 1.28). These are inherited quick beats from v2, not flashes. | ✅ |
| P2 | Density | focus move max gap 18.7 s (≤ 20) · card 35.5 s (≤ 40) · 8.4 img/min · max technique CUT 24.3 % (≤ 25 %) | ✅ |
| P3 | Marks | **Correction:** the 32 v2 HL overlays (29 hand notes + 3 circles) are gone, but **7 handwritten HandNote labels are still rendered** by the Prints/Steps/Switchboard/Tracks shot types: E3-027 «لا يشبه الحكاية» 01:13 · E3-084 «يضغط — يقرأ الإجابة» 03:50 · E3-087 «٧٥ — تأوّه» 03:58 · E3-091 «٣٣٠ — صمت» 04:14 · E3-151 «صديقان أو قريبان» 07:08 · E3-206 «أرجو أن تستمر» 09:53 · E3-261 «يتوقف عند ١٥٠ فولت» 12:31 (sheet `review/E3_v3_handnote_labels_7.jpg`). Two more "hand" items are image content, not overlays: E3-027 red line in the print, E3-057 a hand circling an ad. Pending the owner's call: keep, convert to typeset captions, or delete. Every cut-in frames a listed subject; no faces; no cut-ins on Pexels. | ⚠️ |
| P4 | Text over people | «ولا مرةً واحدة» moved onto R18 (the switch row) and «الطاعة حقيقية» onto R34 (an empty lab). Every KT bed was reviewed. | ✅ |
| P5 | Frozen frames (pacing_qc) | 0; RED only on the end screen (deliberate); WARN 28 → 6 | ✅ |
| A1 | Loudness (final AAC) | **−13.9 LUFS** · LRA 3.1 | ✅ |
| A2 | True peak (AAC) | **−2.1 dBTP**. Chain: one gain stage + `alimiter` (−2 dBTP); no loudnorm. | ✅ |
| A3 | Bed under the VO | −26.2 to −28.5 LUFS (range −31.5 to −23.5); same as v2 | ✅ |
| A4 | SFX audit | 50 sounds: hero 4 / spot 13 / tension 4 / texture 26 / transition 3. 0 whooshes / risers / stamps. 0 sounds in the 0.5 s before a VO word. The loudest is 7 dB below the VO (E3-254 «لا»). | ✅ |
| A5 | Silences | 2 held (L50 the finding, L67 after the Sassen quote). Level inside a held silence ≈ −45 dBFS (room tone). Longest span below −60 dBFS = 0.0 s. None longer than 1.6 s. | ✅ |
| A6 | L30 splice | ±0.9 LU against neighbours; edges click-free | ✅ |
| E1 | Ethics and facts | No screams, Yale audio, Eichmann's face or voice, symbols, or AI images of real people. 26 of 40 throughout. 48.4 % stated with its definition. Poland: the 150 V cap is shown. C06 fixed. | ✅ |
| D1 | Delivery | Dropbox `/Riwaq/E3_THE_OBEDIENCE_TAPES/FINAL_v3/` + `UPLOAD_INVENTORY_E3.md` (every link). **Correction:** marked ✅ at 13:15 while the mp4 and this report were still not uploaded; uploaded in the 16:30 delivery. | ✅ (16:30) |

## 3. Pacing QC (render)

`PACING_QC_FINAL_E3_v3.md`, run on `E3_FINAL_v3_0.5x.mp4` (14:01.57 = VO 13:46.57 + 15 s end screen):

| Metric | v2 | **v3** |
|---|---|---|
| Hard cuts | 238 | **285** |
| Average interval between visual events | 1.44 s | **1.21 s** |
| WARN (4–5 s with no visual change) | 28 | **6** (all on graphics that are animating: the voltage ladder, the steps card on the held silence, the 75 dots) |
| RED (> 5 s) | 1 | **1**: the 15 s end screen (music only, deliberate per the owner's rule) |
| Frozen frames | 0 | **0** |
| Loudness / TP (final mp4) | −14.1 / −1.8 | **−14.0 LUFS / −2.0 dBTP** |

Note: the "scene-map checks" section of pacing_qc reads an old schema (technique "?"). It does not reflect the map; the map's own checks are in P2.

## 4. The four hero sounds and why they are there

| Time | Line | Sound | Why |
|---|---|---|---|
| 08:17.4 | L49 «الخطوة الرابعة… لم يُسقطها أحد» (no one ever skipped step four) | the switch, −10 | The switch is the episode's one hard sound. Here it carries the meaning: step ④ was never skipped. |
| 08:21.4 | L49 «ولا مرةً واحدة» (not even once) | low soft impact, −10 | Lands on the words. Then the **held** silence before «أما بقية الخطوات…». |
| 09:40.9 | L56 «ثم قالوا: لا.» (then they said no) | low soft impact | The refusers' "no": the paradox. |
| 12:10.3 | L70 «كذبة؟ لا» (a lie? no) | low soft impact | The verdict. |

The protest ladder (75 → 150 → 285 V) is a **declared sequence**: clicks rising −21 / −18 / −15, then a tension swell (−21, 0.4 s fade-in) when the learner falls silent. No scream, no human sound.

## 5. Known limits (open, not hidden)

- **Delivery resolution.** The file is 960×540 (0.5×). Sandbox upload is capped at 100 MB, and a 1080p render takes about 3–4 h on 2 CPUs. The full-resolution master render is the same command without `--scale=0.5`; it is a publish step and changes no content.
- ~~S01 (MIT PDF): chunks 3–4 were not read.~~ **Closed 16:30:** S01 read in full (chunks 0–4). Table 2 confirms 300 V ×5, 315 ×4, 330 ×2, 345/360/375 ×1, 450 ×26 → C05 (26/40, "nobody stopped before 300 V") ✅. The intro names the 1933–45 mass killings "on command" → C33 now fully verified on S01 (the Eichmann link itself is S02/1974; the 1963 paper doesn't name him). Discussion/tension pages (sweating, nervous laughter, observers behind one-way mirrors, the 13 explanatory features) contain no number the script uses and **don't contradict any script line**. No change to VO or picture.
- **A/V sync (16:30).** Audio vs the VO master, envelope cross-correlation at 9 points 5…805 s: the 13:15 mux had a constant **−20 ms** (audio early; caused by an unneeded `-itsoffset -0.021333`, the AAC priming was already compensated). Re-muxed without it → **0 ms at every point (r 0.94–0.96), no drift** after the silences and the L30 splice. Picture side: all 79 line-first shots start exactly on their cue onset (max |Δ| = 0.000 s); SRT cards are on cue boundaries (31 of 218 are intra-cue splits of long cues, by design). VO length is 826.57 s vs v2 825.90 s (+0.67 s from the L30 re-voice and silence redesign); picture was rebuilt on the v3 cue sheet, so this does not shift sync.
- **Numbers reconciled.** Marks: v2 had 32 HL rows (the "35" in my earlier note also counted 3 descriptive rows whose hand marks are part of the image). SFX: 107 v2 spots − 28 that disappeared together with the 32 deleted HL rows (quill_scratch ×26, typewriter bell ×2, never logged as drops) = 79 − 29 documented drops = **50**.
