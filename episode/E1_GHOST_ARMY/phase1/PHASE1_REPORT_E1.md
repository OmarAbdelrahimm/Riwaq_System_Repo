# E1 «الجيش الشبح»: Phase 1 Cue Sheet report

- **Status:** DONE → ready for Phase 2 (Scene Map).
- **VO:** `E1_VO_v4_2_MASTER` (voice-03, DRAFT_VO), 14:33.
- **Script:** `SCRIPT_E1_v4_1_humanized.md`.

## Method

- **No ASR model was used.** Whisper weights cannot be downloaded in this environment.
- `scripts/cue_align.py` was run **once per chapter stem**, nine runs in total, at −30 dB with a 0.15 s minimum pause. This is more robust than one pass over 14 minutes, because each run's drift is bounded by its chapter.
- The new `scripts/cue_merge.py` then:
  - merged the runs onto the master timeline;
  - mapped every cue back to its numbered, tagged script line, so the Scene Map inherits the FACT/INFERENCE/NARRATIVE tags and Fxx IDs;
  - added `visual_beats = ceil(dur / 4 s)`, which is the minimum number of visual changes owed to each cue.

## Results

| Metric | Value |
|---|---|
| Cues (sentence-level; splits at . ؟ … ،-pauses) | **235** |
| Script lines mapped | **84 / 84** spoken lines |
| Confidence | **207 HIGH · 28 MED · 0 LOW** |
| Onset check: silence just before each start, speech just after | **235 / 235 pass** |
| Mean cue length | 3.1 s |
| Cues > 5 s, each needing ≥ 2 visual beats in Phase 2 | 38. The longest are #173 (12.5 s, Viersen plan), #192 (12.0 s, F36 indicators), #111 (11.3 s, radio traffic), #126 (11.0 s, special effects) |
| Minimum visual beats owed | **314**, about one change every 2.8 s (brief: 3–5 s) |
| Arabic SRT | 260 cards, ≤ 42 chars/line, ≤ 2 lines, ≤ 6 s. Harakat are stripped for readability |

## Files (`episode/E1_GHOST_ARMY/phase1/`)

- `cue_sheet.csv` / `cue_sheet.json`: n · chapter · script_line · tag · start · end · dur · visual_beats · text · confidence.
- `subtitles_ar.srt`: draft Arabic subtitles, timed to the master.
- `vo_stems_manifest.json`: stem offsets, tempos and line ranges. Use it to re-run the merge.

## Review note

The 28 MED rows are worth a quick listen in the editor. They are mostly short ellipsis fragments such as «شيرمان أمريكية…». If one is off, add `n,start` to an anchors CSV and re-run `cue_align` for that stem only.

## Next: Phase 2, the Scene Map

One row per cue, with:
- the visual;
- the asset and its licensed source (Wikimedia / NARA / LoC / IA);
- the motion technique, within the budget: Ken Burns about 22%, maps 18%, parallax 15%, and so on;
- SFX (at most 1 per event);
- the music role per chapter.

No filler. Every row with dur > 5 s gets its visual_beats.
