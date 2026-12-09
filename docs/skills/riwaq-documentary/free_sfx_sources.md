# Free SFX sources: recorded sounds that `sfx_forge` cannot fake

Checked 2026-12-04. The sandbox cannot download from these hosts (curl is blocked), so **the owner downloads the files and uploads them to Drive**:
`01-BRAND/SKILL_RIWAQ_DOCUMENTARY/SFX_PACK_V2/recorded/`

Then send the Drive link and the agent logs every file in `assets.csv` (file · source URL · licence · download date).

## Licence summary (read before use)

| Source | Licence | Attribution | Notes |
|---|---|---|---|
| BigSoundBank (Joseph Sardin) | CC0 / public-domain equivalent ([licence](https://bigsoundbank.com/licenses.html)) | not required (optional credit: "Additional sounds: Joseph SARDIN - BigSoundBank.com") | Not registered in Content ID; 48 kHz/24-bit field recordings. **First choice.** |
| Sonniss #GameAudioGDC 2026 | Sonniss GDC licence v2.0 ([licence](https://sonniss.com/gdc-bundle-license/)) | not required | 7.47 GB, 5 zips ([download](https://gdc.sonniss.com/)). Commercial and synced video OK. **Do not redistribute the raw files as a pack**; sharing inside the team is allowed. No AI training. Huge pro-grade battle/foley/ambience coverage |
| Mixkit | Mixkit Sound Effects Free License | not required | YouTube use explicitly allowed. Short medieval battle and horse clips |
| Pixabay SFX | Pixabay Content License ([terms](https://pixabay.com/service/terms/)) | not required | No standalone redistribution. Keep the page URL as proof if a Content ID claim appears |
| Freesound | per file: **use CC0 only** (CC-BY only if credited; never NC) | depends | Login required |

## Shopping list (exact pages)

| Need | Page | Licence | Use in Riwaq |
|---|---|---|---|
| Market / bazaar walla | [Outdoor Market #2 (2:50, 48k/24)](https://bigsoundbank.com/outdoor-market-2-s3378.html) | CC0 | Baghdad/Cairo souq beds. The speech is French: keep it −35 dB or lower so words aren't intelligible, and high-cut it |
| Crowd 50–60 people | [Crowd of 50-60 People #2 (3:21)](https://bigsoundbank.com/crowd-of-50-60-people-2-s3516.html) | CC0 | courts, mosques, assemblies (low, filtered) |
| Horses | [Horses (0:18)](https://bigsoundbank.com/horses-s0289.html) + related gallop pages linked from it | CC0 | cavalry, couriers |
| Horses (more) | [Mixkit, Horse category](https://mixkit.co/free-sound-effects/horse/): "Horse fast gallop in the dirt", "Scared stallion horse" | Mixkit free | gallop passes |
| Battle (short hits) | [Mixkit, Medieval Battle](https://mixkit.co/free-sound-effects/medieval-battle/): sword hits, "Arrow shot through air" | Mixkit free | siege moments, 1 SFX per event |
| Battle bed / cavalry charge | [Pixabay, "battle horse"](https://pixabay.com/sound-effects/search/battle%20horse/): "Battle preparations", "cavalry charge hooves" | Pixabay | under maps of campaigns |
| Sword clash | [Freesound #334169 "Sword Clash"](https://freesound.org/people/loudernoises/sounds/334169/) | CC0 | hit on a stamp/verdict |
| Storm / rain | [Rain and Thunder #4 (34:53, 48k/24)](https://bigsoundbank.com/storm-and-rain-4-s2719.html) | CC0 | floods, sieges, omens |
| Sea / coast | [BigSoundBank, seaside search](https://bigsoundbank.com/search?q=seaside): choose "Sea of the Beach of Dellec #2" (loopable). **Avoid "Beach and Sea" (it has holidaymakers' voices)** | CC0 | Mediterranean, Andalus crossings |
| Everything else, pro-grade | [Sonniss GDC 2026 bundle](https://gdc.sonniss.com/) (+ older years in the archive) | Sonniss GDC | whole battle/foley/ambience library; keep it on the private Drive |

## Rules
- Max 1 SFX per event. Crowd and battle beds sit as the ambience layer (−30…−40 dB under the VO).
- Never use modern-sounding material (traffic, phones, modern speech in a clear language).
- Every file goes into `assets.csv` with `kind=sfx`, its URL, its licence and the date.
