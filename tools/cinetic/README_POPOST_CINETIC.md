# Popost + Cinetic on Riwaq

Owner request (2026-12-20): install both projects and use them together. Install or restore everything with
`bash scripts/setup_media_tools.sh`, then run `. /tmp/popost-env.sh` in each shell.

| | Popost 4.6.31 (npm, pinned) | Cinetic @3f7836b (GitHub, MIT, pinned) |
|---|---|---|
| Strongest at | **reading a reference**: shots, cuts, camera, motion curves, transitions, sound, spoken words with times; **comparing** a render with the reference, shot by shot | **directing motion**: launch/explainer direction, 8 compositing effects, kinetic type, pace review, score/SFX listening room, export review |
| Engine | its own HTML/Chrome renderer + ffmpeg | Python + Skia (Studio v3) and a Remotion 4.0.545 kit with a motion library (Cinetic 2) |
| Here | local only: popost.ai is unreachable, so no link parsing, AI clips, hosted TTS or login | everything local; its sound catalog links (mixkit etc.) are unreachable |

## The combined pipeline

1. **Study the reference.** Run `bash scripts/ref_study.sh ref.mp4 /tmp/study/<name> ar`. Popost writes `describe`, `look` and `transcript` (local Whisper). Cinetic writes `tempo`. `STUDY.md` indexes it all.
   - Open the frames before deciding anything. The labels are measurements and can be wrong.
2. **Direct.** Cinetic Studio's references decide what moves first, how one shot becomes the next, and where the eye reads:
   - `launch.md`, `effects.md`, `type-and-vfx.md`, `directing.md`.
   - Popost's replication notes keep the reference's structure and rhythm.
3. **Build** in the renderer that fits the job:
   - **Riwaq episodes:** this repo's Remotion compositions (`src/compositions/*`). Cinetic 2's motion-library pieces (turns, fx, type, camera) are Remotion components and can be ported in. Note the version gap: Riwaq is on 4.0.533, the Cinetic kit on 4.0.545.
   - **Effect plates and title animations:** Cinetic Studio `fx.py` / `kinetic.py`, written as frames or ProRes/H.264 and placed in Remotion.
   - **Social remakes (vertical shorts):** a Popost video project (`popost video draft` / `template` / `render`), which stays editable.
4. **Review.**
   - Popost: `popost video compare ref.mp4 cut.mp4` (shot-by-shot scores, worst shots) and `popost video look --against`.
   - Cinetic: `tempo.py` on the rough cut (weak seconds) and `review.py` on the export.
   - Riwaq QC as always: loudness, decode, frame sheet, and the owner's ears. Measurements never approve a mix.

## Arabic: two Riwaq patches to Cinetic (`tools/cinetic/*.patch`, applied by the setup script)

- **`lettering_bidi.patch`:** Cinetic Studio shaped a whole line as one right-to-left run, so numbers and Latin inside Arabic came out reversed («1974» → «4791», «٦٠» → «٠٦»).
  - Now each line is split into bidi runs. A line that contains Arabic gets an RTL base.
  - Verified against Chrome with `dir=rtl` on 5 lines: a year, «٦٠٪», «26 من 40», «Milgram قال لا», and «1,974 … ٣٫٥٪ (تقريبًا)».
  - Cinetic's own suite still passes.
- **`kit_type_arabic.patch`:** two fixes in the Cinetic 2 `<Words>` component.
  - The `rise` clip cut the dots under «ي» (0.14em of room against ~0.4em needed).
  - `by="char"` split Arabic letters apart, which breaks their joins.
  - Now Arabic text animates by word and gets a deeper clip. Verified on a render.

Fonts: neither tool ships Arabic faces. Use the repo's `public/fonts` (IBM Plex Sans Arabic, Amiri, Aref Ruqaa); the setup script also makes them available to Chrome through fontconfig.

## Limits (be explicit with the owner)

- **No on-screen text reading (OCR).** No Arabic-capable reader can be installed here.
- **Whisper-small is a second ear, not listening.** Proper names can slip (it heard «أغوستس» for «أغسطس»).
- **skia-python runs on the CPU only.** It loads through a no-op GL/EGL stub (`glstub.c`) because there are no GPU libraries.
- **Licenses:**
  - Popost: free for our own work, including paid work. Reselling it or hosting it for others needs their licence. What we make is ours.
  - Cinetic: MIT.
  - Remotion: free up to 3 people, company licence above that.
  - Cinetic's sound catalog: each recording has its own terms.
- **Riwaq rules still apply:**
  - no AI images of real people;
  - re-enactments are labelled;
  - nothing is published without the owner.
