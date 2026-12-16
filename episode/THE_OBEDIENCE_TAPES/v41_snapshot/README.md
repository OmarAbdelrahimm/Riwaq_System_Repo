# v4.1 snapshot (frozen 2026-12-16, before v4.2)

Exact v4.1 copies of the files that v4.2's in-place writers overwrite: `cue_sheet.json/.csv`, `subtitles_ar.srt`, `scene_map.json/.csv`, `mix_plan_E3.json` and `score_plan_E3.json`. They are the reference for every v4.2 diff.

`phase3/retime_v41.py` reads `cue_sheet.json` from here as the music clock. v4.2 changes the VO only inside fixed endpoints, so the score stays sample-identical to v4.1.
