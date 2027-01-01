# E2 «محاكمة القهوة» — v2 re-production (Focus FX v2 + Cards kit)

> **APPROVED (2026-12-08): v2 is the official E2 cut and replaces v1.** It is READY_FOR_REVIEW and not published.
> Dropbox `FINAL/`: https://www.dropbox.com/scl/fo/ugt67qoo093gafzf2m02g/AHpVxhV6uh2JqOOI_4x9dWA?rlkey=zq9440gqri6rtnueuutef0nwy&dl=0
> The v1 cut is archived in `ARCHIVE_v1_SUPERSEDED/`. Use the credits line below, not the v1 line.

**Date:** 2026-12-08 · **Owner request:** «عيد انتاج الحلقة E2 وزود اصول لو محتاج» · **Status:** READY_FOR_REVIEW (never published by us)
v1 is kept for reference (Dropbox `ARCHIVE_v1_SUPERSEDED/`, composition `E2Final`). v2 = composition **`E2FinalV2`** (same component, `v2: true`).

## What did not change (approved)
- Script, VO (voice-03, 7 stems → `E2_VO_MASTER`), shot timing (scene_map.json, 197 shots, 745.0 s).
- Score (26 generated segments, D/Hijaz theme), SFX pack, mix plan → re-generated bit-for-bit from the repo
  (tracked cue/mix files unchanged in `git diff`). Mix: **I −14.5 LUFS · TP −1.5 dBTP · LRA 3.1**, 48 kHz.
- Owner rules: no Kaaba / Haram interior / holy landmark; no on-screen tags, stamps, file IDs or AI labels;
  music-only end screen; no next-episode promise.

## What changed (picture only)
A beat layer `phase2/v2_beats.json` overrides **104 of 197 shots** with the approved kit (SKILL §4b); the other shots render as v1.

| Kind | Count | Notes |
|---|---|---|
| FocusPull (fp) | 24 | rack focus between two subjects; one with LightSweep (the physicians' scales) |
| Loupe | 15 | botanical plate, cherries, letter→seal, Constantinople map, London table… |
| DetailLift | 5 | cup, cherries, pot, council papers («شهود»), Tahtakale pot («أول مقهى») |
| LightSweep + dust (sweep) | 18 | over v1 folios/plates, once on a swapped plate |
| Image swap | 21 | repeated plates replaced by new N*/A2* plates (same technique, new picture) |
| PhotoDeal | 6 | openings of the trial, Cairo riot, Istanbul spread, state & taxes, London patrons, verdict board |
| PortraitArch | 2 | Qansuh al-Ghuri (A07), Charles II (A05) |
| FigureCard | 4 | ١٥١١→١٦٧٥, ٢٠—٣٠ per circle, «بنسٌ واحد», ١٠ أيام |
| QuoteSlip | 6 | «لم يكن في الكأس خمر», «الرواياتُ تختلف», «البُنّ مباحٌ مفيد», «المشكلة في الهيئة… لا في البُنّ», «يومًا واحدًا تقريبًا», «مكتبَ العِرفان» |
| CompareCards | 3 | يُفسد/يُعين · مكة شهادة/القاهرة تجربة · مكة ١٥١١/لندن ١٦٧٥ |

Every number or quote on a card is said in the VO (no new claims; e.g. the 50→600 coffeehouse figure is **not** used because the script does not say it).

## §4b density — `scripts/check_v2_density.py` → **PASS**
| Rule | v1 | v2 |
|---|---|---|
| Focus move every ≤ 20 s, never the same move twice in a row | none | **62 moves · worst gap 19.5 s · 0 adjacent repeats** |
| Card every ≤ 40 s, types rotated | chapter cards only | **41 cards · worst gap 38.5 s** (kit cards + chapter cards + name plates + folios) |
| ≥ 8 distinct images / minute (average) | 4.7 (3–6) | **8.2** (7–10 per full minute) |
| No technique > 25 %; FocusPull ≤ 15 % | KB 24.8 % | max PX 12.8 % · FocusPull 12.3 % |

## New assets (logged in `phase2/assets_E2.csv`, now 66 rows)
- **AI reconstructions (9):** N01 scribe/mahdar · N02 market coffee seller · N03 decree read · N04 roasting pan · N05 pot & cups ·
  N07 Istanbul coffeehouse storyteller · N08 1633 shuttered coffeehouse · N09 London coffee house 1670s · N10 proclamation post.
  QC: N06 (Ottoman scholars) **rejected** — a large mosque dome dominates the background (holy-landmark rule).
  N01 page script and N10 sign/proclamation lines were softened in post so no fake text is readable; N03's decree is never magnified.
- **Public-domain archive (3, Wikimedia Commons, PD Mark):** A20 Braun & Hogenberg *Cairo* (1572) · A21 Braun & Hogenberg
  *Byzantium nunc Constantinopolis* (1572) · A22 Hollar *Long View of London* (1647, 960 px → inserts/prints only).
  Rejected: «Konstantin Kapıdağlı 002» (it is Selim III, not Murad IV).

## YouTube description — credits line (replace the v1 line)
> بعض المشاهد في هذه الحلقة إعادة تصوّر فنية مولَّدة بالذكاء الاصطناعي لأحداث تاريخية، وليست صورًا أرشيفية. الصور الأرشيفية من الملك العام (Wikimedia Commons): Köhler's Medizinal-Pflanzen (1887) · Antoine-Ignace Melling · John Michael Wright (Charles II) · Cristofano dell'Altissimo (Qansuh al-Ghuri, Uffizi) · *The Coffeehous Mob* (Ned Ward, 1710) · Georg Braun & Frans Hogenberg, *Civitates Orbis Terrarum* (1572) · Wenceslaus Hollar, *Long View of London* (1647). الموسيقى والمؤثرات أصلية من إنتاج رِواق. المصادر: Ralph Hattox, *Coffee and Coffeehouses* (1985) وغيرها — القائمة الكاملة في sources.md.

## Not done / open
- No extra soft SFX were added for the new focus moves (§4b allows ≤ 1 per move; "many moves get none"). The approved mix was kept as-is.
- Render, QC and delivery results: see the section below (appended after the render).

## Render, QC & delivery (v2)
- **Render:** composition `E2FinalV2`, 22,350 frames @ 30 fps = 745.0 s, 9 chunks × 2,640 frames, CRF 18, 1920×1080; ~82 min on 2 CPUs.
- **Mux:** video concat + `mix_master_48k.wav` (`apad` + `-t 745.0`), AAC 320k 48 kHz, faststart → `E2_v2_FINAL_1080p_MASTER.mp4` (663,161,865 B).
- **Pacing QC** (`PACING_QC_E2_v2.md`, run on the 1080p master): RED 0 · FROZEN 0 · WARN 35 (v1: 49) · 214 hard cuts + 354 soft events, average change every 1.46 s · 0 cuts in the first 3 s.
- **Audio QC:** I −14.5 LUFS (PASS) · TP −1.2 dBTP (PASS) · 48 kHz (PASS).
- **720p review copy:** 2-pass x264 at 720k video + AAC 160k → 83,428,470 B. (A CRF 22 encode came out at 120.7 MB, over the 100 MB upload cap.)
- **Merge kit v2** (`phase4/merge_kit_v2/`): the v1 kit renamed to `E2_v2_FINAL_1080p_partNN` → `E2_v2_FINAL_1080p_MASTER.mp4`.
  Tested locally: the merged output's audio MD5 and video stream MD5 are **identical** to the master.
- **Dropbox** `/Riwaq/E2_THE_TRIAL_OF_COFFEE/FINAL/` (READY_FOR_REVIEW; originally uploaded as `V2_FOCUSFX/`, renamed to `FINAL/` after approval). Every size was verified after upload:
  - `E2_v2_FINAL_720p.mp4` (83,428,470 B)
  - `E2_subtitles_ar.srt` (the v1 file; VO and timing are unchanged)
  - `1080p_parts/`:

    | Part | Size (B) |
    |---|---|
    | 00 | 79,364,965 |
    | 01 | 75,952,942 |
    | 02 | 71,149,447 |
    | 03 | 77,436,773 |
    | 04 | 85,905,284 |
    | 05 | 97,112,153 |
    | 06 | 70,912,919 |
    | 07 | 77,028,812 |
    | 08 | 28,313,698 |

  - The merge kit (`merge_windows.bat`, `merge_mac.command`, `README_MERGE_AR.txt`) is in `1080p_parts/` with the parts.
- **Minor open note:** in the N10 proclamation-post shot (~626 s), a small Latin word ("PROCLAMATION") may be legible on the sheet. It is period-plausible and not a fake Arabic text, but it can be blurred in a later pass if wanted.
