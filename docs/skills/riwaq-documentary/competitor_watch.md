# Competitor and technique watch (standing duty)

**When:** at every Phase 0, and monthly. **Owner mandate (2026-12-04):** watch competitors, channels in the same niche and modern techniques; learn what draws viewers and how to execute it best; apply it; keep evolving the رِواق identity.

## Procedure (≈ 30–45 min)
1. **Watch-list pass.** For each channel below, look at the last 3–5 uploads: title pattern, thumbnail, first 30 s, signature technique, length, and how often the visuals change (spot-check with `scripts/ref_analyze.py` on any reference the owner supplies; never download from YouTube).
2. **Outliers.** Note any video that is doing at least 2× the channel's normal views and work out why: topic, packaging or the edit.
3. **Platform changes.** Search for YouTube updates this month (ranking, metrics, features).
4. **Technique scan.** New editing or animation techniques (AE/Remotion tutorials, motion-design trends).
5. **Decide.** For each finding, choose **adopt / test / avoid** and say where it lands: `SKILL.md`, `data/brand.json` (plus `docs/BRAND_CHANGELOG.md`), or a component.
6. **Log.** Append a dated entry below. Never copy designs, thumbnails, music or footage. Learn principles only (editorial standard plus ASSETS_LICENSE).

## Watch-list
**Arabic niche:**
- الشرق الوثائقية (Asharq Documentary);
- الجزيرة الوثائقية;
- هيستوريا Historia (battles and leaders);
- ميديا العرب (Islamic history);
- community favourites (verify before relying on them): حيدورانت.

**International references:**
- Magnates Media (2.5D camera, one canvas);
- Johnny Harris / Vox (maps, posterized graphics);
- Kings and Generals and HistoryMarche (animated campaign maps);
- Fall of Civilizations (slow, primary sources, licence logs).

## Log

### 2026-12-04: first pass (web research; no video downloads)
| Finding | Source | Decision |
|---|---|---|
| YouTube says there is no single fixed ranking weight. Satisfaction (surveys, return visits) counts next to watch time, and recommendations are *pulled* per viewer | [OutlierKit summary of YouTube statements](https://outlierkit.com/resources/youtube-algorithm-updates/), [Insider Consulting](https://insiderconsulting.substack.com/p/the-youtube-algorithm-changed-again) | **Adopt:** pay off every promise. The hook must be honest (no bait), and every chapter ends with an earned answer plus a new question |
| Since 24 Aug 2026, public views count from the first frame. CTR, AVD and retention stay on *engaged views* | OutlierKit (above) | **Adopt:** compare episodes on engaged views in Studio |
| Recommendation updates (1 Sep 2026) favour original content and cut the reach of re-uploads | OutlierKit (above) | Our model already fits: original VO, original SFX (sfx_forge), labelled reconstructions |
| LLM-based content understanding helps specific, niche topics find their audience | Insider Consulting (above) | **Adopt:** specific titles and angles ("what if…", one decisive night/document) over generic "history of X" |
| Multi-language audio tracks are pushed ("global by default"); auto-dubbing is rolling out | Insider Consulting; [MilX](https://milx.app/en/news/what-changed-in-the-youtube-algorithm-in-2026) | **Test:** an English audio track on the best-performing episode. Needs owner approval of voice/dub (DRAFT_VO rules) |
| Sources disagree on whether Shorts lift long-form (Insider: a related Short helps; MilX: separate engines) | both above | **Test:** a Short per episode that teases the long video's core question; measure it |
| History is a top-RPM faceless niche; long-form (15+ min) and a hook in the first 30 s dominate; pattern interrupts every 20–40 s | [Glock Media, Nov 2026 sample of 40 outlier channels](https://www.glockmedia.com/Glock-Media-Blog/faceless-youtube-niches-breaking-out-november-2026) (estimates) | Keep 10–14 min for now; **test** a 15–18 min flagship. Re-hook cadence of 60–90 s stays, with micro-interrupts (visual or sound) every 20–40 s |
| "A still image dies after about 4 s"; a recurring chapter graphic makes progress visible in long videos | [Creatune](https://www.creatuneagency.com/en/blog/retention-editing-for-youtube/) | **Adopted:** the ≤ 5 s static rule plus the new `ArcadeProgress` signature chapter card (brand 2.0) |
| Arabic niche channels are mostly presenter- or montage-led; few use a consistent archival-paper identity with forensic annotation | channel pages for Asharq, Al Jazeera Documentary, Historia, ميديا العرب | **Differentiator:** keep رِواق's evidence-desk look (manuscript, hand notes, typewriter dates, red seal) and avoid generic stock montage |

**Next pass:** 2027-01-04, or at the next Phase 0, whichever comes first.

### 2026-12-08: Phase 0 pass for E2 «محاكمة القهوة: مكة 1511» (web search; no video downloads)
| Finding | Source | Decision |
|---|---|---|
| English Short "Mecca banned coffee in 1511" (Apr 2026) and a long-form "How Did a Berry Take Over the World?" (Sep 2026) that opens on the 1511 trial | YouTube search results (youtube.com/shorts/5uMApKwTLVw, youtube.com/watch?v=rMQ8dbn-9cY) | The topic is **warm, not saturated**. Differentiate on structure: one trial across 5 cities / 164 years, not "history of coffee" |
| Arabic web coverage is article-led (Al Jazeera Culture, 2 Oct 2026; Muʾnis Bukhārī, 10 Nov 2026; Al Jazeera History 2017). No polished long-form Arabic documentary found | aljazeera.net/culture/2026/10/2/…, albukhari.com/93663 | **Opportunity:** a premium Arabic archival-paper treatment. Do **not** reuse Al Jazeera's line «الخوف كان من المجلس أكثر منه من الفنجان»; build the angle on the decree's own Zamzam analogy («الهيئة… لا البُنّ») |
| Popular retellings repeat legends as fact (Kaldi's goats; Murad IV beheading drinkers in disguise; "Suleiman lifted the ban in 1524") | Several blogs; know-your-history.com | **Differentiator:** separate fact from legend on screen through narration only (no tags), per SKILL §9 |
| Secondary sources disagree on whether al-Ghawrī ratified or softened the Mecca ban | Al Jazeera 2017 vs Al Jazeera 2026 / Ḥafriyyāt / Dar al-Fikr | Flagged NOT VERIFIED; resolve from al-Jazīrī / Hattox before the script locks |

