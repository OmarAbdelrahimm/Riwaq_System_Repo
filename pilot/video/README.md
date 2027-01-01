# Riwaq EP1: Remotion project (full episode, 330 s)

One composition, `RiwaqEP1`: 1920×1080, 30 fps, 9900 frames (330 s). Visual style: v7.
Scenes follow `pilot/asr/output/review/storyboard_timing.json` (47 scenes) and the per-scene picks in `pilot/images/picks.json`.
Photos are the approved set from `pilot/images/approved/` (PD, CC BY, CC BY-SA only).

## What is in the repo

| Path | What it is |
|---|---|
| `src/Pilot.tsx` | All 47 scenes (v7 for scenes 1–4; maps, counters, timelines, drawings, cards and photo cards for the rest), sweeps, logo and captions |
| `src/theme.ts` | All colours and the duotone table (theme variables, one file) |
| `src/data.json` | Caption cues and word times for 0–330 s. Built by `scripts/build_data.py` from `pilot/asr/output/review/` |
| `src/fonts.ts` | Loads Cairo (400/700/900) before rendering |
| `src/Root.tsx`, `src/index.ts` | Composition and entry point |
| `scripts/sync-assets.mjs` | Copies photos and fonts into `public/` (both git-ignored) |
| `scripts/build_data.py` | Rebuilds `src/data.json` from the caption SRT and the aligned word file |
| `package.json`, `package-lock.json` | Exact versions (Remotion 4.0.553, React 18.3.1) |

**Not in the repo, on purpose:** `node_modules/`, the narration audio, rendered video, and copies of the photos and fonts.

## Set up

```bash
cd pilot/video
npm ci
npm run sync      # copies photos (../images/approved) and Cairo fonts into public/
```

`npm run typecheck` runs the TypeScript check.

## Audio (not in the repo)

The narration master (`pilot/asr/input/ruwaq-full-narration.mp3`) and the mixed episode track are not rendered by Remotion.
The render is silent; the mix is muxed into the MP4 afterwards (ffmpeg). Music is in `music/` with its credits (`CREDITS.md`).
`<Pilot hasAudio>` exists only as a hook for a future mixed WAV at `public/audio/episode_mix.wav`.

## Render

```bash
npm run render                                  # silent, out/ruwaq-ep1_full_330s_silent.mp4
npx remotion still src/index.ts RiwaqEP1 out/check.png --frame=300
```

If Remotion cannot find a browser, run `npx remotion browser ensure` first, or pass `--browser-executable=/path/to/chrome`.

## Timings

Caption cues come from `ruwaq-full-narration.captions.srt` (141 cues, 0–329.89 s). Word times come from `ruwaq-full-narration.aligned.json` (651 words; all matched by `scripts/build_data.py`).
Scene starts come from `storyboard_timing.json`. Scene boundaries and key animation times are constants in `src/Pilot.tsx`.
