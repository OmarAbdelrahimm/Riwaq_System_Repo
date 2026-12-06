# E1 «الجيش الشبح»: analysis for re-production in brand 2.0

Date: 2026-12-06. Source: Drive «رواق - حزمة التنفيذ الكاملة» (`1nSrK5I7DTy-gnTzNJ4Byzsq7G4yy8gSW`). Local copies are in `google_drive/` (gitignored).

## 1. What exists (inventory)

| Asset | State | Verdict for re-production |
|---|---|---|
| `03_SCRIPT_E1_GHOST_ARMY_v2.md` | 8 chapters, 19:20, ~2,270 narrator words + 9 dialogue lines (81 words). Every line is tagged `[FACT]` / `[DRAMATIZATION]` / `[INFERENCE]` and carries a `[SOURCE_CARD]` | **Strong. Keep it as the backbone.** It is fact-corrected: the unit is 1,100+ men, not "20 men" |
| Old `سكربت_E1_الجيش_الشبح.md` (v1, root folder) | Hook says «20 رجلاً فقط» | **Do not use.** The hook is factually wrong (v2 itself corrects it) |
| `01_FACT_CHECK_SHEET_E1.csv` (50 claims) + `02_SOURCES_SHEET_E1.md` (S1–S13) | Gate-1 quality, with permitted VO wording and forbidden-claim warnings | Port to `sources.md` + the assets CSV |
| `05_SHOT_LIST_v1_E1.csv` (140 shots) | Built for **AI re-enactment video** (Higgsfield, 35 mm cinematic) | **Rebuild as a brand-2.0 Scene Map** (archive-first). The timing is reusable as a guide only; the edit will follow the real VO |
| `04_CONTINUITY_BIBLE_E1.md` + LookDev board (11 AI stills) | Photoreal fictional characters (Hans, Daniel, Tommy, Eli), inflatable M4, sonic half-track, Viersen map, disclaimer card | Usable as **labelled reconstructions only** (`إعادة تصوّر`). Brand v1 colours (burgundy #5E2230) → switch to seal_red #B23A2E |
| `VOICE_01…` 8 narrator chunks + `VOICE_02` dialogue cues + manifest | Text only. Official voice = `omar_el_clone_v1` (ElevenLabs), **not recorded** | **BLOCKER: no final VO** |
| `QC_01/QC_02_DRAFT_VO.wav` | 24.7 s + 38.0 s, 44.1 kHz/16-bit mono, fallback voice | Ear-test drafts only; not usable as the master |
| `TEST_03_viersen_map_14s.mp4` | Gate-5 map test | Reference only; the new MapRegion/route system replaces it |
| `thumbnail_E1_ghost_army.png` | Approved thumbnail (old plan) | Keep as candidate A; make 2 more under brand 2.0 |

**Conclusion:** E1 was never produced as a finished video. It stopped at Gate 5: tests plus draft VO.

## 2. Why brand 2.0 is a big upgrade for this episode

- **A real public-domain archive exists.** Photos of the Ghost Army's inflatables, the sonic half-tracks and the unit patch are works of the U.S. federal government: PD in the US, and on Wikimedia Commons / NARA. The old plan rebuilt everything with AI video, which is paid, raises YPP "inauthentic content" risk, and breaks the brand's archive-first rule. Plan: archive first → forensic Ken Burns, torn-paper inserts, red-pin evidence board. AI is used only for dramatized beats, always labelled «إعادة تمثيل/إعادة تصوّر».
- **Signature technique candidate (the episode is itself about deception):** «ثلاث قنوات للخداع» (three channels of deception). The frame splits into Sight / Sound / Signal lanes:
  - photo + HandCircle;
  - a live waveform from the sonic-deception sound;
  - a Morse tape typed in IBM Plex Mono.

  The lanes "agree" (gold) or are "revealed" (seal-red stamp «وهم»). Hans' analysis scene becomes the three lanes converging on one pin. This has not been used on any earlier Riwaq episode.
- **Colour logic from the old map is kept and re-mapped to brand 2.0:**
  - parchment = real;
  - gold = decoy;
  - seal_red dashed = German estimate / inference.

## 3. Gaps and conflicts (owner decisions needed)

1. **Final VO (blocker).** The brief says "do not start without the final VO". Options:
   - (a) the owner records the 8 chunks plus the dialogue with `omar_el_clone_v1` and uploads 48 kHz WAVs;
   - (b) a platform voice (voice-01, as for Baghdad), tagged DRAFT_VO;
   - paid ElevenLabs through the agent is not available: no key, and the policy needs permission.
2. **Length.** The script runs 19:20; the brief asks for 10–14 min. The YPP plan (watch hours) argues for the long form, and competitor watch suggests testing a 15–18 min flagship. Options:
   - keep about 19 min;
   - condense to about 13–14 min (≈1,550 words; cut Ch2 headcounts, merge Ch4+Ch5, trim the Ch8 3133 correction);
   - long version plus a Short.
3. **Dramatized characters.** Brand 2.0 prefers the evidence-desk look to photoreal fictional faces. Options:
   - (a) keep the 9 dialogue lines with distinct voices and the labelled AI stills (parallax, no AI video);
   - (b) turn dialogue into on-screen "intercept transcripts" (typewriter + HandNote) read by the narrator or left silent, with no fictional faces;
   - (c) a hybrid: Hans only, as a silhouette/POV.
4. **Hook.** v2 opens on Hans' dialogue. Brand 2.0 wants the first frame = strongest image and the first line = strongest fact. Proposal: open on the real archive photo of 4 soldiers lifting a "tank", with the 93 lbs ≈ 42 kg fact on line 1, then cut to Hans.
5. **Music.** WWII Europe needs a darker, more orchestral palette than the current library: Sinister Cathedral, A Hand In The Dark, Dark Tranquility and Warzone fit. Humoresque for the outro is OK. No oriental tracks are needed for this episode.

## 4. Re-production plan (after decisions + VO)

Phase 0 report + Style Bible (STOP) → cue_align on the real VO → Scene Map (archive-first, ≤25 % per technique, timeline mandatory: 1942–2024 span) → assets CSV + asset_qc → rough cut + pacing_qc → mix_doc (−14 LUFS / −1.5 dBTP) → final 1080p + Arabic SRT + 3 thumbnails → READY_FOR_REVIEW.
