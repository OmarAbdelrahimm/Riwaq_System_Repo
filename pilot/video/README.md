# Riwaq EP1 pilot: Remotion project (v5, first 30 s)

One composition, `RiwaqPilot30`: 1920×1080, 30 fps, 900 frames (30 s).
The code in this folder is v5. Photos are the approved set from `pilot/images/approved/`.

## What is in the repo

| Path | What it is |
|---|---|
| `src/Pilot.tsx` | The four scenes (1908 cards; counter 40→5 with map and caravan; Medina → Mecca; 1864 timeline), sweeps and captions |
| `src/theme.ts` | All colours and the duotone table (theme variables, one file) |
| `src/data.json` | Caption cues and word times for 0–30 s, plus key times. Built from `pilot/asr/output/review/` (see below) |
| `src/fonts.ts` | Loads Cairo (400/700/900) before rendering |
| `src/Root.tsx`, `src/index.ts` | Composition and entry point |
| `scripts/sync-assets.mjs` | Copies photos and fonts into `public/` (both git-ignored) |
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

The v5 render was video-only because the narration WAV is not in the repo. To add audio:

1. Put the 30-second narration at `public/audio/vo_0_30_v2.wav`.
2. Render with `--props='{"hasAudio":true}'` (see below).

## Render

```bash
npm run render                                  # video only, out/pilot_30s_v5.mp4
npx remotion render src/index.ts RiwaqPilot30 out/pilot_30s_v5.mp4 --props='{"hasAudio":true}'
npx remotion still src/index.ts RiwaqPilot30 out/check.png --frame=300
```

If Remotion cannot find a browser, run `npx remotion browser ensure` first, or pass `--browser-executable=/path/to/chrome`.

## Timings

`src/data.json` caption cues come from `pilot/asr/output/review/ruwaq-full-narration.captions.srt`. Word times come from `ruwaq-full-narration.aligned.json`. Cues starting at or after 30.0 s are dropped. Key times used by the scenes:

| Event | Time (s) |
|---|---|
| Counter 40 | 13.66 |
| Counter 5 ("خمس") | 16.04 |
| "القطر" (train stops) | 18.14 |
| "مكة" card | from 21.72 |
| "1864" card | from 28.44 |

Scene boundaries and the camera timing are constants at the top of `src/Pilot.tsx`. If the timings change, update the constants there too.

## Sources

- Photos: see `pilot/images/approved/MANIFEST.csv` (photographer, licence, link, sha256 per file).
- 1864 date: proposal by Charles Zimpel, 1864. Sources: مجلة الرافد; Erenow, "The Iron Road" (https://erenow.org/common/illustrated-history-of-railway/52.php).
