import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider, useTheme } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook, ForensicKenBurns, HandCircle, HandNote, TypewriterText, HighlightText, RedTimeline, TornPaperInsert, TornWipe, prog, DOC_EASE, DRAW_EASE, src, jit } from "../components/doc";
import { FocusPull, Loupe, DetailLift, LightSweep, DustMotes, PhotoDeal, PortraitArch, FigureCard, QuoteSlip, CompareCards, PhotoBed, LaidPaper } from "../components/doc";
import { CoffeeRing, Parchment, ROAST } from "./CoffeeStyleBible";
import shotsJson from "../../episode/THE_TRIAL_OF_COFFEE/phase2/scene_map.json";
import v2Json from "../../episode/THE_TRIAL_OF_COFFEE/phase2/v2_beats.json";

/**
 * E2 «محاكمة القهوة: مكة 1511» — rough cut → final composition.
 * Driven 1:1 by episode/THE_TRIAL_OF_COFFEE/phase2/scene_map.json (197 shots on VO v1, 729.95 s + music-only end screen).
 * Identity: Style Bible §2 — laid paper (never a flat dark fill behind text), black + gold, ONE red accent,
 * signature «حلقة البُنّ» (coffee-ring stain lands on judged documents; ring markers on the journey map).
 * Owner rules: no on-screen tags / HUD / stamps / file IDs / «إعادة تصور» labels (AI disclosed via YouTube only);
 * no Kaaba, Haram interior or holy landmark; legends shown as paper cut-outs; no next-episode promise.
 * Only cleared assets render (assets_E2.csv v1.1): AI R*, PD archive A01 A02 A05 A07 A16, designed B*.
 */

export interface Shot {
  shot_id: string; chapter: string; script_line: number; tag: string; start: number; end: number; dur: number;
  technique: string; assets: string; visual: string; sfx: string; on_screen: string; music: string; vo_text: string;
  i?: number;
}
const SHOTS_RAW = shotsJson as unknown as Shot[];
export const E2_DURATION_S = 745.0;

const P = "projects/THE_TRIAL_OF_COFFEE/";
const AI_FILES: Record<string, string> = {
  R01: "R01_mecca_night_circle_1511", R02: "R02_muhtasib_alley_lamps_out", R03: "R03_yemen_sufi_night_dhikr", R04: "R04_yemen_coffee_cherries_terraces",
  R05: "R05_mocha_harbour_dhows", R07: "R07_students_riwaq_cups", R08: "R08_mecca_coffeehouse_market", R09: "R09_council_judges_hall",
  R10: "R10_two_physicians_testify", R11: "R11_lone_mufti_dissent", R12: "R12_crier_burning_sacks", R13: "R13_rider_sealed_letter",
  R14: "R14_cairo_citadel_sultan_letter", R15: "R15_cairo_riot_smashed_pots", R16: "R16_qadi_experiment", R17: "R17_tahtakale_first_coffeehouse_1554",
  R19: "R19_istanbul_fire_1633", R20: "R20_disguised_sultan_alley_legend", R23: "R23_modern_hand_cup", R25: "R25_cup_passing_hands_macro",
  // v2 batch (2026-12-08) — logged in assets_E2.csv v1.2
  N01: "N01_scribe_mahdar_lamplight", N02: "N02_cairo_street_coffee_sellers", N03: "N03_cairo_court_decree_read", N04: "N04_roasting_beans_pan_fire",
  N05: "N05_copper_pot_cups_still_life", N07: "N07_istanbul_coffeehouse_storyteller", N08: "N08_istanbul_shuttered_coffeehouse_night",
  N09: "N09_london_coffeehouse_1670s", N10: "N10_london_proclamation_post",
};
type ImgInfo = { file: string; archive: boolean; aspect: number; portrait?: boolean };
const IMAGES: Record<string, ImgInfo> = {
  ...Object.fromEntries(Object.entries(AI_FILES).map(([k, f]) => [k, { file: `${P}ai/${f}.jpg`, archive: false, aspect: 2560 / 1429 }])),
  A01: { file: P + "archive/A01_Coffea_arabica_Koehler_1887.jpg", archive: true, aspect: 1572 / 2168, portrait: true },
  A02: { file: P + "archive/A02_Melling_Ottoman_Coffeehouse_960px.jpg", archive: true, aspect: 960 / 610 },
  A05: { file: P + "archive/A05_Charles_II_JM_Wright.jpg", archive: true, aspect: 2400 / 3060, portrait: true },
  A07: { file: P + "archive/A07_Qansuh_al_Ghuri_Altissimo.jpg", archive: true, aspect: 1724 / 2249, portrait: true },
  A16: { file: P + "archive/A16_Coffeehous_Mob_1710.jpg", archive: true, aspect: 689 / 1082, portrait: true },
  A20: { file: P + "archive/A20_Braun_Hogenberg_Cairo_1572.jpg", archive: true, aspect: 2111 / 1508 },
  A21: { file: P + "archive/A21_Braun_Hogenberg_Constantinople_1572.jpg", archive: true, aspect: 2206 / 1510 },
  A22: { file: P + "archive/A22_Hollar_Long_View_London_1647_960px.jpg", archive: true, aspect: 960 / 660 },
};
/** chapter backdrops for text shots on the «image» side (blurred + graded, never a flat fill) */
const BG: Record<string, string[]> = {
  "00_intro": ["R01", "R25", "R09"], "01_yemen": ["R03", "R04", "R05"], "02_mecca": ["R08", "R09", "R11"], "03_cairo": ["R14", "R09", "R01"],
  "04_street": ["R15", "R16", "R08"], "05_istanbul": ["R17", "R20", "R19"], "06_london": ["R23", "R01", "R17"], "07_verdict": ["R23", "R01", "R07"],
};

const SHOTS: Shot[] = SHOTS_RAW.map((s, i) => ({ ...s, i }));

/* ───────── helpers ───────── */
const AR_DIG = "٠١٢٣٤٥٦٧٨٩";
const western = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIG.indexOf(d)));
const clean = (s: string) => (s === "-" ? "" : s.replace(/«?إعادة تصور»?/g, "").trim());
const quoteOf = (s: string) => s.match(/«([^»]+)»/)?.[1] ?? "";
const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s);
const assetList = (s: Shot) => s.assets.split("+").filter(Boolean);
const imageOf = (s: Shot) => assetList(s).find((a) => IMAGES[a]);
const has = (s: Shot, ...k: string[]) => k.some((w) => s.visual.includes(w));
const seedN = (s: Shot, k: string) => random(s.shot_id + k);
const ringSfx = (s: Shot) => s.sfx.startsWith("cup_set_wood");
const bgOf = (s: Shot, k = 0) => {
  const l = BG[s.chapter] ?? ["R01"];
  return IMAGES[l[((s.i ?? 0) + k) % l.length]].file;
};
/** text side alternates so adjacent text shots never share a ground */
const paperSide = (s: Shot) => (s.i ?? 0) % 2 === 0;

/* ───────── grounds ───────── */
const PhotoGround: React.FC<{ s: Shot; img?: string; blur?: number; light?: number }> = ({ s, img, blur = 7, light = 0.45 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  const dir = seedN(s, "bd") > 0.5 ? 1 : -1;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "linear-gradient(135deg,#3a2c1f,#1c1712 60%,#3a2a1c)" }}>
      <Img src={src(img ?? bgOf(s))} style={{ position: "absolute", inset: -60, width: "calc(100% + 120px)", height: "calc(100% + 120px)", objectFit: "cover", transform: `scale(${1.04 + 0.05 * p}) translateX(${dir * (p - 0.5) * 40}px)`, filter: `blur(${blur}px) sepia(.5) saturate(.85) contrast(1.06) brightness(${light})` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(40,28,18,0) 0%, rgba(28,22,16,.55) 90%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(160deg, rgba(194,164,105,.22) 0%, rgba(28,27,25,0) 45%, rgba(74,47,29,.25) 100%)" }} />
    </AbsoluteFill>
  );
};
/** laid paper desk with a soft push (text shots, folios, boards) */
const PaperGround: React.FC<{ s: Shot; tone?: number; children?: React.ReactNode; push?: number }> = ({ s, tone = 0, children, push = 0.035 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + push * p}) rotate(${jit(s.shot_id + "pr") * 0.6}deg)` }}>
        <Parchment tone={tone} seed={s.shot_id} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(74,47,29,.28) 100%)" }} />
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Ground: React.FC<{ s: Shot; children: React.ReactNode }> = ({ s, children }) =>
  paperSide(s) ? <PaperGround s={s}>{children}</PaperGround> : (<AbsoluteFill><PhotoGround s={s} />{children}</AbsoluteFill>);

/** small paper strip with typed text (dates, places, names) — reads as part of the collage, never a HUD */
const PaperSlip: React.FC<{ text: string; x?: number; y?: number; at?: number; right?: boolean; size?: number; rot?: number }> = ({ text, x = 90, y = 820, at = 0.5, right = true, size = 38, rot = -1.5 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = prog(frame, fps, at, at + 0.35, DOC_EASE);
  if (!text) return null;
  const mono = /\d|[٠-٩]/.test(text) && text.length < 30;
  return (
    <div style={{ position: "absolute", [right ? "right" : "left"]: x, top: y, transform: `rotate(${rot}deg) translateY(${(1 - a) * 30}px)`, opacity: a, padding: "12px 26px", background: "linear-gradient(175deg,#f5ecd8,#e9dcbf)", boxShadow: "0 10px 22px rgba(0,0,0,.45)", direction: "rtl" }}>
      <TypewriterText text={text} at={at + 0.1} cps={24} size={size} font={mono ? "mono" : "body"} cursor={false} />
    </div>
  );
};

/* ───────── image renderers ───────── */
/** cover image with drift + pseudo-2.5D: a foreground slice moves faster than the plate, fog drifts against it */
const Plate: React.FC<{ s: Shot; img: ImgInfo; layers?: boolean }> = ({ s, img, layers = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, fps, 0, Math.max(1, s.dur), (t) => t);
  const dir = seedN(s, "dir") > 0.5 ? 1 : -1;
  const ox = 35 + seedN(s, "ox") * 30, oy = 40 + seedN(s, "oy") * 20;
  const flicker = has(s, "lamp", "Lamp", "flicker") ? 1 + 0.03 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37) : 1;
  const base: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${ox}% ${oy}%` };
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#120f0c" }}>
      <Img src={src(img.file)} style={{ ...base, transform: `scale(${1.02 + 0.04 * p}) translateX(${dir * (p - 0.5) * 24}px)`, filter: `contrast(1.04) saturate(.92) brightness(${flicker})` }} />
      {layers && (
        <Img src={src(img.file)} style={{ ...base, clipPath: "inset(64% 0 0 0)", transform: `scale(${1.06 + 0.07 * p}) translateX(${dir * (p - 0.5) * 70}px)`, filter: `contrast(1.04) saturate(.92) brightness(${flicker * 0.96}) blur(.6px)` }} />
      )}
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(18,14,10,.55) 0%, rgba(18,14,10,0) 34%)", transform: `translateX(${-dir * (p - 0.5) * 110}px) scale(1.2)` }} />
    </AbsoluteFill>
  );
};

const PX: React.FC<{ s: Shot }> = ({ s }) => {
  const id = imageOf(s);
  if (!id) return <KT s={s} />;
  return (
    <AbsoluteFill>
      <Plate s={s} img={IMAGES[id]} />
      <PaperSlip text={clean(s.on_screen)} />
    </AbsoluteFill>
  );
};

/** archive portraits / small prints: torn-paper insert on the laid-paper desk, slow push */
const ArchiveOnDesk: React.FC<{ s: Shot; id: string; note?: string }> = ({ s, id, note }) => {
  const I = IMAGES[id];
  const portrait = !!I.portrait;
  const w = portrait ? (I.aspect < 0.7 ? 470 : 560) : 1000;
  const x = portrait ? 760 + seedN(s, "ax") * 120 : 900;
  return (
    <PaperGround s={s} tone={1} push={0.06}>
      <CoffeeRing cx={1500} cy={260} r={150} at={0} opacity={0.22} seed={s.shot_id + "desk"} />
      <TornPaperInsert image={I.file} x={x} y={520} w={w} aspect={I.aspect} rotate={-2 + seedN(s, "rt") * 3} bw={false} seed={s.shot_id} from={seedN(s, "fr") > 0.5 ? "right" : "left"} />
      {note && <HandNote text={note} x={portrait ? 1760 : 1700} y={portrait ? 560 : 960} at={0.7} size={54} rotate={-4} colorKey="seal_red" seed={s.shot_id + "n"} />}
    </PaperGround>
  );
};

const KB: React.FC<{ s: Shot }> = ({ s }) => {
  const id = imageOf(s);
  if (!id) return <KT s={s} />;
  const I = IMAGES[id];
  const on = clean(s.on_screen);
  if (I.archive) return <ArchiveOnDesk s={s} id={id} note={on && isArabic(on) && on.length < 26 ? on : undefined} />;
  const cup = has(s, "cup", "Cup", "hand", "hands");
  const fx = cup ? 0.55 : 0.3 + seedN(s, "fx") * 0.4, fy = cup ? 0.55 : 0.3 + seedN(s, "fy") * 0.35;
  return (
    <AbsoluteFill>
      <ForensicKenBurns image={I.file} dur={s.dur} focus={{ x: fx, y: fy }} zoom={1.08} startZoom={1.0} />
      <PaperSlip text={on} />
    </AbsoluteFill>
  );
};

/* ───────── documents (folios) ───────── */
const FOLIO: Record<string, { head: string; lines: string[]; key?: string }> = {
  B04: { head: "محضرُ مجلس مكة · ٩١٧ هـ", lines: ["اجتمع العلماءُ والقضاةُ بأمر المحتسب", "في أمرِ الشراب المسمّى قهوة", "وما يجري في مجالسه من اجتماعٍ ولهو"] },
  B05: { head: "جوابُ السلطان قانصوه الغوري", lines: ["فليُمنع ما يُفعل على هيئة شرب الخمر", "من الاجتماع والدوران والملاهي", "أمّا الشرابُ نفسه فلا"], key: "الهيئة" },
  B08: { head: "فتوى · أبو السعود أفندي", lines: ["بيوتُ القهوة", "ما يجري فيها من لهوٍ وتجمّع", "يُنظر فيه بما يحفظ النظام"], key: "البيوت" },
  B09: { head: "BY THE KING · A PROCLAMATION FOR THE SUPPRESSION OF COFFEE-HOUSES", lines: ["أخبارٌ كاذبة وخبيثة", "تُنشر للتشهير بحكومة جلالته", "وتُقلق سلامَ المملكة"] },
  B14: { head: "رالف هاتوكس · «القهوة والمقاهي» ١٩٨٥", lines: ["لم يكن الشرابُ هو المشكلة وحده", "بل ما يجتمع حوله الناس"] },
};
const Folio: React.FC<{ s: Shot; kind: string; typeLine?: string; highlight?: string }> = ({ s, kind, typeLine, highlight }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const F = FOLIO[kind] ?? FOLIO.B04;
  const k = prog(frame, fps, 0.2, Math.max(1, s.dur), DOC_EASE);
  const lineIn = (i: number) => prog(frame, fps, 0.15 + i * 0.22, 0.6 + i * 0.22, DRAW_EASE);
  const blurred = has(s, "blurred", "withheld", "edge visible", "still blurred");
  const english = kind === "B09";
  const ring = ringSfx(s) || has(s, "ring stain", "coffee ring", "Coffee ring", "ring lands");
  const seal = s.sfx === "seal_press_01";
  const T: React.CSSProperties = { fontFamily: headlineFont, fontSize: 60, color: color("ink_deep"), lineHeight: 1.8 };
  return (
    <PaperGround s={s} tone={0} push={0}>
      <AbsoluteFill style={{ transformOrigin: `${45 + seedN(s, "fo") * 10}% 52%`, transform: `scale(${1 + 0.08 * k})` }}>
        <div style={{ position: "absolute", left: 240, right: 240, top: 110, bottom: 110, border: `2px solid ${color("sepia_archive")}`, outline: `1px solid ${color("sepia_archive")}`, outlineOffset: 10, opacity: 0.5 }} />
        <div style={{ position: "absolute", left: 320, right: 320, top: 170, direction: english ? "ltr" : "rtl", textAlign: "center" }}>
          <div style={{ fontFamily: english ? headlineFont : headlineFont, fontSize: english ? 30 : 40, letterSpacing: english ? 3 : 0, color: color("sepia_archive"), opacity: lineIn(0) }}>{F.head}</div>
          <div style={{ width: 420 * lineIn(0), height: 2, background: color("gold"), margin: "10px auto 30px" }} />
          <div style={{ direction: "rtl", filter: blurred ? "blur(7px)" : "none" }}>
            {F.lines.map((l, i) => {
              const hl = highlight && l.includes(highlight);
              if (hl) {
                const [a, b] = l.split(highlight!);
                return (
                  <div key={i} style={{ ...T, opacity: lineIn(i + 1) }}>
                    {a}<HighlightText text={highlight!} at={0.9 + i * 0.2} size={60} colorKey="ink_deep" barKey="seal_red" barOpacity={0.3} font="headline" />{b}
                  </div>
                );
              }
              return <div key={i} style={{ ...T, opacity: lineIn(i + 1) }}>{l}</div>;
            })}
          </div>
          {typeLine && (
            <div style={{ marginTop: 26, direction: "rtl" }}>
              <TypewriterText text={typeLine} at={0.5} cps={16} size={56} font="headline" cursor={false} />
            </div>
          )}
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: "absolute", right: 340, top: 760 + i * 40, height: 12, width: `${40 + random(s.shot_id + i) * 20}%`, background: color("stone"), opacity: 0.14 }} />
        ))}
        {ring && <CoffeeRing cx={1290 + seedN(s, "rx") * 120} cy={640 + seedN(s, "ry") * 80} r={150} at={0.45} opacity={0.85} seed={s.shot_id} />}
        {seal && <WaxSeal x={1450} y={880} at={0.35} />}
      </AbsoluteFill>
      <span style={{ display: "none", fontFamily: monoFont }} />
    </PaperGround>
  );
};
/** wax seal: a physical object pressed on the folio (no text, no stamp label) */
const WaxSeal: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = prog(frame, fps, at, at + 0.25, DOC_EASE);
  return (
    <div style={{ position: "absolute", left: x - 70, top: y - 70, width: 140, height: 140, borderRadius: "46% 54% 50% 50%", opacity: a, transform: `scale(${1.25 - 0.25 * a})`, background: "radial-gradient(circle at 38% 34%, #d0574a, #B23A2E 50%, #6d1f17 100%)", boxShadow: "0 8px 14px rgba(0,0,0,.35), inset 0 0 0 14px rgba(0,0,0,.12)" }}>
      <div style={{ position: "absolute", inset: 30, borderRadius: "50%", border: "3px solid rgba(255,220,200,.25)" }} />
    </div>
  );
};
/** typeset title page (Naironi 1671 / Galland 1699) — design, not a facsimile */
const TitlePage: React.FC<{ s: Shot; kind: string }> = ({ s, kind }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const naironi = kind === "B15";
  const L = naironi ? ["DE SALUBERRIMA", "POTIONE", "CAHUE", "SEU CAFE NUNCUPATA", "DISCURSUS", "FAUSTI NAIRONI BANESII", "ROMAE · MDCLXXI"] : ["DE L'ORIGINE", "ET DU PROGREZ", "DU CAFÉ", "SUR UN MANUSCRIT ARABE", "DE LA BIBLIOTHEQUE DU ROY", "A CAEN · M.DC.XCIX"];
  const z = 1 + 0.07 * prog(frame, fps, 0, s.dur, DOC_EASE);
  const year = naironi ? "MDCLXXI" : "M.DC.XCIX";
  return (
    <PaperGround s={s} tone={1}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${z})` }}>
        <div style={{ width: 760, height: 940, background: "linear-gradient(170deg,#f4ead3,#e6d6b2)", boxShadow: "0 30px 60px rgba(0,0,0,.4)", transform: `rotate(${-1.5 + seedN(s, "t") * 3}deg)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, border: `1px solid ${color("sepia_archive")}` }}>
          {L.map((l, i) => {
            const a = prog(frame, fps, 0.1 + i * 0.12, 0.4 + i * 0.12);
            const big = i === 2 ? 92 : i < 2 ? 54 : 30;
            return (
              <div key={i} style={{ opacity: a, fontFamily: i < 3 ? headlineFont : monoFont, fontSize: big, letterSpacing: i < 3 ? 6 : 3, color: color("ink_deep"), position: "relative" }}>
                {l.includes(year) ? (<>{l.replace(year, "")}<span style={{ position: "relative" }}>{year}{has(s, "underline") && <span style={{ position: "absolute", left: 0, right: 0, bottom: -8, height: 4, background: color("seal_red"), transformOrigin: "right", transform: `scaleX(${prog(frame, fps, 1.2, 1.7)})` }} />}</span></>) : l}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {has(s, "حكاية") && <HandNote text="حكاية" x={1700} y={420} at={1.0} size={64} colorKey="seal_red" seed={s.shot_id} />}
      {clean(s.on_screen) && <PaperSlip text={clean(s.on_screen)} at={0.8} />}
    </PaperGround>
  );
};
/** name plate for figures without a cleared portrait (no invented likeness) */
const NamePlate: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const [name, role] = clean(s.on_screen).split("·").map((x) => x.trim());
  const a = prog(frame, fps, 0.15, 0.6, DOC_EASE);
  return (
    <PaperGround s={s} tone={1} push={0.05}>
      <CoffeeRing cx={600} cy={300} r={170} at={0} opacity={0.18} seed={s.shot_id + "np"} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl", flexDirection: "column", gap: 20 }}>
        <div style={{ width: 560 * a, height: 2, background: color("gold") }} />
        <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 130, color: color("ink_deep"), opacity: a }}>{name}</div>
        {role && <div style={{ fontFamily: bodyFont, fontSize: 46, color: color("sepia_archive"), opacity: prog(frame, fps, 0.5, 0.9) }}>{role}</div>}
        <div style={{ width: 560 * a, height: 2, background: color("gold") }} />
      </AbsoluteFill>
    </PaperGround>
  );
};

const ARC: React.FC<{ s: Shot }> = ({ s }) => {
  const a = assetList(s);
  const id = imageOf(s);
  if (a.includes("B15") || a.includes("B16")) return <TitlePage s={s} kind={a.includes("B15") ? "B15" : "B16"} />;
  if (a.includes("B17")) return <NamePlate s={s} />;
  const folio = a.find((x) => FOLIO[x]);
  if (folio) {
    const on = clean(s.on_screen);
    const typed = folio === "B04" && on && !FOLIO.B04.lines.some((l) => l.includes(on)) ? on : undefined;
    return <Folio s={s} kind={folio} typeLine={typed} />;
  }
  if (id) return <ArchiveOnDesk s={s} id={id} />;
  return <KT s={s} />;
};

/* ───────── kinetic type ───────── */
const KT: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, monoFont } = useTheme();
  const a = assetList(s);
  if (a.includes("B05")) {
    const q = clean(s.on_screen) || quoteOf(s.visual);
    return <Folio s={s} kind="B05" typeLine={q} highlight={has(s, "الهيئة") ? "الهيئة" : undefined} />;
  }
  if (a.includes("B10")) return <EndMark s={s} />;
  const on = clean(s.on_screen);
  let text = on || quoteOf(s.visual) || "";
  if (!text) return <PaperGround s={s} />;
  const paper = paperSide(s);
  const strike = has(s, "struck", "crossed out", "strike");
  const replaced = has(s, "→") && has(s, "crossed out");
  let after = "";
  if (replaced) {
    const parts = text.split("…");
    text = "البُنّ";
    after = parts[0].includes("الهيئة") ? "الهيئة… لا البُنّ" : on;
  }
  const isNum = /\d|[٠-٩]/.test(text) && text.replace(/[^\d٠-٩]/g, "").length >= 1 && text.length < 22 && a.includes("B11");
  const push = 1 + 0.05 * prog(frame, fps, 0, s.dur, (t) => t);
  const words = text.split(/\s+/);
  const big = text.length < 8 ? 190 : text.length < 16 ? 140 : text.length < 30 ? 100 : 72;
  const ls = prog(frame, fps, 0.7, 1.05);
  const red = !has(s, "red question mark") && (has(s, "in red", "red-brown", " red") || has(s, "red"));
  const gold = has(s, "gold");
  const ink = paper ? color("ink_deep") : color("parchment");
  const col = isNum ? (paper ? color("ink_deep") : color("gold_light")) : red && !gold ? color("seal_red") : gold ? (paper ? color("gold") : color("gold_light")) : ink;
  const press = has(s, "stamped") ? 1 + 0.18 * (1 - prog(frame, fps, 0.05, 0.3, DOC_EASE)) : 1;
  const count = isNum ? Number(western(text).replace(/[^\d]/g, "")) : 0;
  const shownNum = isNum && count > 0 ? Math.round(count * prog(frame, fps, 0.1, Math.min(1.4, s.dur * 0.5), DOC_EASE)) : 0;
  const numText = isNum && count > 0 ? text.replace(/[\d٠-٩]+/, String(shownNum).replace(/\d/g, (d) => AR_DIG[+d])) : text;
  return (
    <Ground s={s}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 160px", transform: `scale(${push * press})`, textShadow: paper ? "none" : "0 4px 26px rgba(0,0,0,.7)", flexDirection: "column", gap: 30 }}>
        <div style={{ direction: "rtl", textAlign: "center", fontFamily: isNum ? monoFont : headlineFont, fontWeight: 700, fontSize: big, lineHeight: 1.25, color: col, position: "relative", opacity: replaced ? 1 - 0.45 * prog(frame, fps, 1.1, 1.5) : 1 }}>
          {isNum ? numText : words.map((w, i) => {
            const k = prog(frame, fps, 0.06 + i * 0.09, 0.36 + i * 0.09);
            return (
              <span key={i} style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * 26}px)`, marginLeft: big * 0.22, color: /؟/.test(w) ? color("seal_red") : undefined }}>{w}</span>
            );
          })}
          {strike && <div style={{ position: "absolute", left: -20, right: -20, top: "52%", height: Math.max(8, big * 0.08), background: color("seal_red"), transformOrigin: "right", transform: `scaleX(${ls})` }} />}
        </div>
        {after && (
          <div style={{ fontFamily: "Aref Ruqaa, serif", fontSize: 110, color: color("seal_red"), direction: "rtl", opacity: prog(frame, fps, 1.2, 1.6), transform: "rotate(-3deg)" }}>{after}</div>
        )}
      </AbsoluteFill>
      {(ringSfx(s) || has(s, "coffee ring", "ring stain")) && <CoffeeRing cx={paper ? 1560 : 1600} cy={paper ? 250 : 260} r={140} at={0.35} opacity={paper ? 0.75 : 0.5} seed={s.shot_id} />}
    </Ground>
  );
};

/** music-only end screen mark (no next-episode promise) */
const EndMark: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const on = clean(s.on_screen);
  const isTag = on.length > 8;
  const idx = s.i ?? 0;
  const cont = assetList(SHOTS[Math.max(0, idx - 1)] ?? s).includes("B10") && idx > 0; // second end shot continues
  const last = idx >= SHOTS.length - 1;
  const a = cont ? 1 : prog(frame, fps, 0.2, 1.0, DOC_EASE);
  const out = last ? interpolate(frame / fps, [s.dur - 1.4, s.dur - 0.1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  // continuous slow drift across both end shots (no frozen frames): scale + light sweep
  const tAll = (cont ? (SHOTS[idx - 1]?.dur ?? 0) : 0) + frame / fps;
  const drift = 1 + 0.006 * tAll;
  const sweep = -40 + tAll * 18;
  return (
    <PaperGround s={s} push={0.02}>
      <AbsoluteFill style={{ opacity: out, transform: `scale(${drift})` }}>
        <AbsoluteFill style={{ background: `linear-gradient(105deg, transparent ${sweep}%, rgba(194,164,105,0.16) ${sweep + 8}%, transparent ${sweep + 16}%)` }} />
        <CoffeeRing cx={960} cy={500} r={250} at={cont ? -5 : 0.1} opacity={0.5} seed="endring" />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 22, direction: "rtl" }}>
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 180, color: color("ink_deep"), opacity: a, letterSpacing: 4 }}>رِواق</div>
          <div style={{ width: 380 * a, height: 2, background: color("gold") }} />
          <div style={{ fontFamily: bodyFont, fontSize: 42, color: color("sepia_archive"), opacity: isTag ? prog(frame, fps, 0.4, 1.0) : 0.0 }}>{isTag ? on : ""}</div>
        </AbsoluteFill>
      </AbsoluteFill>
    </PaperGround>
  );
};

/* ───────── highlights / logs / collage ───────── */
const HL: React.FC<{ s: Shot }> = ({ s }) => {
  const a = assetList(s);
  const id = imageOf(s);
  const on = clean(s.on_screen);
  if (a.includes("B13")) return <Humoral s={s} lit />;
  const folio = a.find((x) => FOLIO[x]);
  if (folio) return <Folio s={s} kind={folio} highlight={folio === "B05" ? "الهيئة" : folio === "B08" ? "البيوت" : folio === "B09" ? "أخبارٌ كاذبة وخبيثة" : undefined} />;
  if (a.includes("B06") && !id) return <Board s={s} />;
  if (id && IMAGES[id].archive) return <ArchiveOnDesk s={s} id={id} note={on || undefined} />;
  if (!id) return <KT s={s} />;
  const gold = has(s, "Gold", "gold");
  const wide = has(s, "whole circle", "encloses");
  const cx = wide ? 960 : 620 + seedN(s, "cx") * 680, cy = wide ? 560 : 380 + seedN(s, "cy") * 260;
  const note = on || (isArabic(quoteOf(s.visual)) ? quoteOf(s.visual) : "");
  return (
    <AbsoluteFill>
      <Plate s={s} img={IMAGES[id]} layers={false} />
      <HandCircle cx={cx} cy={cy} rx={wide ? 640 : 190} ry={wide ? 300 : 120} at={0.35} colorKey={gold ? "gold_light" : "seal_red"} stroke={7} seed={s.shot_id} />
      {note && <HandNote text={note} x={Math.min(1820, cx + (wide ? 700 : 460))} y={Math.max(160, cy - 180)} at={0.7} size={60} colorKey={gold ? "gold_light" : "seal_red"} arrowTo={{ x: cx + 100, y: cy - 60 }} seed={s.shot_id + "n"} />}
      {ringSfx(s) && <CoffeeRing cx={cx} cy={cy} r={170} at={0.4} opacity={0.6} seed={s.shot_id + "r"} />}
    </AbsoluteFill>
  );
};

const LOG: React.FC<{ s: Shot }> = ({ s }) => {
  const { color, headlineFont } = useTheme();
  const on = clean(s.on_screen);
  return (
    <PaperGround s={s} tone={1}>
      <div style={{ position: "absolute", left: 300, top: 170, width: 1320, height: 740, background: "linear-gradient(175deg,#f6eddb,#ebdfc4)", boxShadow: "0 25px 60px rgba(0,0,0,.3)", padding: "80px 100px", direction: "rtl", transform: `rotate(${jit(s.shot_id) * 1.2}deg)` }}>
        <TypewriterText text={on || "سؤالان"} at={0.15} cps={14} size={96} font="headline" />
        <div style={{ display: "flex", gap: 60, marginTop: 60, fontFamily: headlineFont, fontSize: 120, color: color("seal_red"), justifyContent: "center" }}>
          <span>١</span><span>٢</span>
        </div>
      </div>
    </PaperGround>
  );
};

/** humoral diagram (hot/cold × wet/dry) — the physicians' argument */
const Humoral: React.FC<{ s: Shot; lit?: boolean }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont } = useTheme();
  const arrow = has(s, "arrow");
  const Q = [["حارّ رطب", -1, -1], ["حارّ يابس", 1, -1], ["بارد رطب", -1, 1], ["بارد يابس", 1, 1]] as const;
  const litA = prog(frame, fps, 0.6, 1.0);
  return (
    <PaperGround s={s} tone={1}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <circle cx={760} cy={540} r={330} fill="none" stroke={color("sepia_archive")} strokeWidth={3} opacity={0.7} />
        <line x1={430} y1={540} x2={1090} y2={540} stroke={color("sepia_archive")} strokeWidth={2} opacity={0.5} />
        <line x1={760} y1={210} x2={760} y2={870} stroke={color("sepia_archive")} strokeWidth={2} opacity={0.5} />
        {Q.map(([t, dx, dy], i) => {
          const on = t === "بارد يابس";
          const a = prog(frame, fps, 0.1 + i * 0.12, 0.4 + i * 0.12);
          return (
            <g key={t} opacity={a}>
              {on && <path d={`M 760 540 L ${760 + 330 * 1} 540 A 330 330 0 0 1 760 870 Z`} transform={`scale(${dx === 1 ? 1 : -1},1)`} fill={color("seal_red")} opacity={0.18 * litA} />}
              <text x={760 + dx * 170} y={540 + dy * 170 + 16} textAnchor="middle" fontFamily={headlineFont} fontSize={52} fill={on ? color("seal_red") : color("ink_deep")} fontWeight={on ? 700 : 400}>{t}</text>
            </g>
          );
        })}
        {arrow && (
          <>
            <path d="M 960 760 C 1160 820, 1300 700, 1390 600" fill="none" stroke={color("seal_red")} strokeWidth={6} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - prog(frame, fps, 0.4, 1.1, DRAW_EASE)} />
            <g opacity={prog(frame, fps, 0.9, 1.3)} transform="translate(1480 470)">
              <circle cx={0} cy={-120} r={46} fill="none" stroke={color("ink_deep")} strokeWidth={5} />
              <path d="M -60 -60 L 60 -60 L 46 160 L -46 160 Z" fill="none" stroke={color("ink_deep")} strokeWidth={5} />
            </g>
          </>
        )}
      </svg>
      {arrow && <HandNote text="تُفسد البدن" x={1820} y={860} at={1.0} size={58} colorKey="seal_red" seed={s.shot_id} />}
    </PaperGround>
  );
};

/** paper-collage board: name slips, photo inserts, red thread, cut-out legend figures */
const Board: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, handFont } = useTheme();
  const imgs: string[] = assetList(s).filter((x) => IMAGES[x]);
  const on = clean(s.on_screen);
  const prevOn = clean(SHOTS[Math.max(0, (s.i ?? 0) - 1)]?.on_screen ?? "");
  let slips: string[] = [];
  if (!imgs.length) {
    if (has(s, "Two paper slips")) slips = on.split("·").map((x) => x.trim()).filter(Boolean);
    else if (has(s, "second slip")) slips = [prevOn, on].filter(Boolean);
    else if (has(s, "between the two slips")) slips = [clean(SHOTS[Math.max(0, (s.i ?? 0) - 2)]?.on_screen ?? ""), prevOn].filter(Boolean);
    else if (on && on !== "؟") slips = [on];
  }
  const vq = quoteOf(s.visual);
  const handQ = !on && !imgs.length && !slips.length && vq && has(s, "Red note", "Ruqaa", "handwritten") ? vq : "";
  if (!on && !imgs.length && !slips.length && vq && !handQ && !has(s, "thread")) slips = [vq];
  const petitions = has(s, "petitions");
  if (!imgs.length && !slips.length && has(s, "thread", "courtroom")) imgs.push("R09", "R16", "A02", "A16");
  const thread = has(s, "thread", "links both");
  const legend = has(s, "goat", "figure becomes");
  const split = has(s, "Split collage", "side by side") && imgs.length >= 2;
  const qmark = on === "؟";
  return (
    <PaperGround s={s} tone={1} push={0.04}>
      <CoffeeRing cx={300} cy={250} r={140} at={0} opacity={0.22} seed={s.shot_id + "b"} />
      {split ? (
        <>
          <TornPaperInsert image={IMAGES[imgs[0]].file} x={1380} y={500} w={760} aspect={IMAGES[imgs[0]].aspect} rotate={2.5} bw={false} seed={s.shot_id + "a"} from="right" />
          <TornPaperInsert image={IMAGES[imgs[1]].file} x={540} y={540} w={760} aspect={IMAGES[imgs[1]].aspect} rotate={-2.5} at={0.25} bw={false} seed={s.shot_id + "b"} from="left" />
          {has(s, "شهادة") && <HandNote text="شهادة" x={1600} y={900} at={0.7} size={64} colorKey="seal_red" seed={s.shot_id + "l"} />}
          {has(s, "تجربة") && <HandNote text="تجربة" x={760} y={930} at={0.7} size={64} colorKey="gold" seed={s.shot_id + "r"} />}
        </>
      ) : imgs.length ? (
        imgs.slice(0, 4).map((id, k) => {
          const pos = [[1340, 360], [560, 380], [1100, 760], [420, 780]][k];
          const I = IMAGES[id];
          const w = I.portrait ? 360 : 560;
          return <TornPaperInsert key={id} image={I.file} x={pos[0]} y={pos[1]} w={w} aspect={I.aspect} rotate={(k % 2 ? -1 : 1) * (2 + k)} at={0.1 + k * 0.25} bw={false} seed={s.shot_id + id} from={k % 2 ? "left" : "right"} />;
        })
      ) : null}
      {legend && <LegendCutout s={s} />}
      {handQ && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl" }}>
          <div style={{ fontFamily: handFont, fontSize: 150, color: color("seal_red"), transform: `rotate(-4deg) scale(${0.96 + 0.04 * prog(frame, fps, 0, s.dur)})`, clipPath: `inset(0 0 0 ${100 - 100 * prog(frame, fps, 0.2, 1.4, DRAW_EASE)}%)` }}>{handQ}</div>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            <path d="M 1380 640 Q 960 690 540 650" fill="none" stroke={color("seal_red")} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - prog(frame, fps, 1.3, 2.1, DRAW_EASE)} />
          </svg>
        </AbsoluteFill>
      )}
      {petitions && [0, 1, 2, 3, 4, 5].map((k) => {
        const t = prog(frame, fps, 0.1 + k * 0.38, 0.45 + k * 0.38, DOC_EASE);
        const rot = [-6, 4, -2, 7, -4, 2][k];
        return (
          <div key={"pt" + k} style={{ position: "absolute", left: 660 + [0, 40, -30, 25, -15, 10][k], top: 250 + [0, -10, 15, -5, 10, 0][k], width: 600, height: 620, background: "linear-gradient(178deg,#faf3e3,#eadbbd)", boxShadow: "0 10px 22px rgba(0,0,0,.35)", transform: `rotate(${rot}deg) translateY(${(1 - t) * -700}px)`, opacity: t, backgroundImage: "repeating-linear-gradient(0deg, transparent 0 38px, rgba(140,106,67,.22) 38px 40px)" }}>
            <div style={{ position: "absolute", right: 60, top: 60, width: 220, height: 6, background: "rgba(28,27,25,.35)" }} />
            <div style={{ position: "absolute", left: 70, bottom: 70, width: 70, height: 70, borderRadius: 35, background: "#7a2a22", opacity: 0.8 }} />
          </div>
        );
      })}
      {slips.map((t, k) => {
        const a = prog(frame, fps, 0.15 + k * 0.4, 0.5 + k * 0.4, DOC_EASE);
        const x = slips.length === 1 ? 960 : k === 0 ? 1300 : 620;
        return (
          <div key={k} style={{ position: "absolute", left: x - 300, top: 430 + (k % 2) * 60, width: 600, padding: "30px 20px", background: "linear-gradient(175deg,#faf3e3,#efe2c6)", boxShadow: "0 14px 24px rgba(0,0,0,.35)", transform: `rotate(${(k % 2 ? 3 : -3)}deg) translateY(${(1 - a) * 300}px)`, opacity: a, textAlign: "center", direction: "rtl", fontFamily: headlineFont, fontWeight: 700, fontSize: t.length > 14 ? 56 : 72, color: color("ink_deep") }}>
            {t}
          </div>
        );
      })}
      {thread && slips.length >= 2 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <path d="M 1300 480 Q 960 700 620 540" fill="none" stroke={color("seal_red")} strokeWidth={5} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - prog(frame, fps, 0.9, 1.6, DRAW_EASE)} />
        </svg>
      )}
      {thread && imgs.length >= 2 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {[[1340, 360], [560, 380], [1100, 760], [420, 780]].slice(0, imgs.length).map(([x, y], k) => (
            <path key={k} d={`M ${x} ${y} Q ${(x + 960) / 2} ${(y + 560) / 2 + 60} 960 560`} fill="none" stroke={color("seal_red")} strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - prog(frame, fps, 0.6 + k * 0.15, 1.3 + k * 0.15, DRAW_EASE)} />
          ))}
        </svg>
      )}
      {thread && imgs.length >= 2 && <HandNote text="الاجتماع" x={1120} y={600} at={1.3} size={70} colorKey="seal_red" seed={s.shot_id + "j"} />}
      {(has(s, "question mark") || qmark) && <div style={{ position: "absolute", left: 890, top: slips.length ? 560 : 380, fontFamily: handFont, fontSize: 220, color: color("seal_red"), opacity: prog(frame, fps, 0.6, 1.0), transform: "rotate(-6deg)" }}>؟</div>}
      {has(s, "رواية") && <HandNote text="رواية" x={1500} y={300} at={0.6} size={74} colorKey="seal_red" seed={s.shot_id + "rw"} />}
      {has(s, "slides off") && <SlideOff s={s} />}
    </PaperGround>
  );
};
/** legend figures as flat paper cut-outs (never photoreal) */
const LegendCutout: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const goat = has(s, "goat");
  const a = prog(frame, fps, 0.2, 0.7, DOC_EASE);
  const hop = goat ? Math.abs(Math.sin(frame / 7)) * 26 : 0;
  return (
    <div style={{ position: "absolute", left: goat ? 640 : 820, top: 300 - hop, opacity: a, transform: `rotate(${goat ? -4 + Math.sin(frame / 7) * 4 : 0}deg) scale(${0.9 + 0.1 * a})`, filter: "drop-shadow(0 12px 10px rgba(0,0,0,.35))" }}>
      <svg width={420} height={480} viewBox="0 0 420 480">
        {goat ? (
          <path d="M80 300 Q70 230 130 210 L250 200 Q300 170 330 120 L350 80 L362 120 L380 90 L376 140 Q372 200 330 230 L320 330 L300 330 L300 260 L180 270 L170 360 L150 360 L140 280 Q100 300 100 360 L80 360 Z" fill="#3b2a1c" stroke="#f3ebdb" strokeWidth={6} />
        ) : (
          <path d="M210 40 Q260 40 268 100 Q300 120 312 200 L340 440 L80 440 L108 200 Q120 120 152 100 Q160 40 210 40 Z" fill="#1f1a15" stroke="#f3ebdb" strokeWidth={6} />
        )}
        {goat && (<><path d="M300 330 L300 360" stroke="#3b2a1c" strokeWidth={12} /><circle cx={60} cy={150} r={14} fill="#B23A2E" /><circle cx={90} cy={120} r={12} fill="#B23A2E" /><path d="M40 200 Q70 120 120 90" stroke="#4d5b2c" strokeWidth={6} fill="none" /></>)}
      </svg>
    </div>
  );
};
const SlideOff: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = prog(frame, fps, 0.6, 1.6, DOC_EASE);
  return (
    <div style={{ position: "absolute", left: 760 + k * 1300, top: 280, transform: `rotate(${k * 25}deg)`, opacity: 1 - k * 0.3 }}>
      <svg width={300} height={420} viewBox="0 0 300 420"><path d="M150 20 Q195 20 200 70 Q228 90 236 160 L250 400 L50 400 L64 160 Q72 90 100 70 Q105 20 150 20 Z" fill="#1f1a15" stroke="#f3ebdb" strokeWidth={6} /><line x1={250} y1={60} x2={250} y2={400} stroke="#1f1a15" strokeWidth={10} /></svg>
    </div>
  );
};

const PC: React.FC<{ s: Shot }> = ({ s }) => (assetList(s).includes("B13") ? <Humoral s={s} /> : <Board s={s} />);

/* ───────── journey map ───────── */
const CITIES: { ar: string; en: string[]; lon: number; lat: number }[] = [
  { ar: "اليمن", en: ["Yemen"], lon: 44.2, lat: 15.4 },
  { ar: "المخا", en: ["Mocha"], lon: 43.25, lat: 13.3 },
  { ar: "مكة", en: ["Mecca"], lon: 39.8, lat: 21.4 },
  { ar: "القاهرة", en: ["Cairo"], lon: 31.2, lat: 30.0 },
  { ar: "دمشق", en: ["Damascus"], lon: 36.3, lat: 33.5 },
  { ar: "حلب", en: ["Aleppo"], lon: 37.2, lat: 36.2 },
  { ar: "إسطنبول", en: ["Istanbul"], lon: 29.0, lat: 41.0 },
  { ar: "لندن", en: ["London"], lon: -0.1, lat: 51.5 },
];
const MX = (lon: number) => 160 + ((lon + 5) / 55) * 1600;
const MY = (lat: number) => 80 + ((55 - lat) / 45) * 920;
/** coarse coastline (hand-simplified, antique-chart wash; not survey-accurate) */
const LAND: [number, number][][] = [
  [[34.2, 31.3], [35, 33], [35.9, 35.4], [36.2, 36.6], [34, 36.3], [32, 36.2], [30, 36.3], [27.3, 37], [26.3, 39.3], [26.5, 40.1], [29, 41], [31, 41.2], [36, 41.6], [41.5, 41.5], [50, 42], [50, 30], [48, 29.5], [50, 26.5], [51.5, 24.5], [56, 26], [60, 22], [55.5, 17.5], [52, 16], [45, 12.8], [43.4, 12.7], [42.8, 16], [39, 22], [36.5, 26], [35, 28], [34.9, 29.5]],
  [[32.3, 31.3], [30, 31.4], [25, 31.8], [20, 32], [15, 32.2], [10.2, 33.6], [10.2, 37.2], [0, 36], [-6, 35.8], [-6, 5], [44, 5], [43.3, 11.9], [42, 15], [39.5, 15.5], [37.3, 18.7], [36.9, 22], [35.5, 24], [33.6, 27.3], [32.6, 29.8]],
  [[-6, 36], [-6, 43.5], [-1.5, 43.4], [-1.2, 46], [-4.6, 48.2], [-1.6, 48.8], [1.6, 50.9], [4, 51.6], [8, 54], [10, 56], [50, 56], [50, 42], [41.5, 41.5], [36, 41.6], [31, 41.2], [29.2, 41.2], [28, 41.1], [26.1, 40.6], [23.6, 40.4], [24, 38], [22.5, 36.4], [21, 37.9], [19.5, 41.6], [15, 44.6], [13.6, 45.7], [12.3, 44.3], [16, 41.4], [18.5, 40.1], [15.7, 38], [13, 41.2], [10.5, 43], [8.8, 44.4], [6, 43.1], [3.2, 43], [3.2, 41.9], [0, 39.5], [-0.5, 38.3], [-2.1, 36.7]],
  [[-6, 50], [1.4, 51.2], [1.7, 52.7], [0, 53.5], [-0.5, 56], [-6, 56]],
];
const BLACK_SEA: [number, number][] = [[28, 41.6], [28, 43.5], [30, 46], [33, 44.5], [36.5, 45.2], [39, 47], [41.6, 42], [36, 41.7], [31, 41.3], [29.2, 41.3]];
const poly = (pts: [number, number][]) => "M " + pts.map(([lo, la]) => `${MX(lo).toFixed(0)} ${MY(la).toFixed(0)}`).join(" L ") + " Z";
const citiesIn = (s: Shot) => {
  const t = s.visual + " " + s.on_screen;
  return CITIES.map((c) => ({ c, i: Math.min(...[c.ar, ...c.en].map((n) => (t.indexOf(n) < 0 ? 1e9 : t.indexOf(n)))) }))
    .filter((x) => x.i < 1e9)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.c);
};
const MAP: React.FC<{ s: Shot }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, handFont, monoFont } = useTheme();
  const id = imageOf(s);
  if (id && has(s, "district", "Istanbul view")) return <DistrictRings s={s} id={id} />;
  let cs = citiesIn(s);
  const spread = has(s, "spread", "beyond", "fear travels");
  if (spread) cs = [CITIES[2], CITIES[3], CITIES[4], CITIES[6]];
  if (has(s, "every city", "each city") && cs.length < 2) cs = [CITIES[1], CITIES[2], CITIES[3]];
  if (!cs.length) cs = [CITIES[2]];
  const route = has(s, "→", "Route", "route", "line", "Arc", "flies", "glides", "travels", "routes");
  const dashed = has(s, "dashed", "letter");
  const last = cs[cs.length - 1];
  const focus = { x: MX(last.lon), y: MY(last.lat) };
  const zoomTo = has(s, "flies", "glides") ? 1.18 : 1.1;
  const z = 1 + (zoomTo - 1) * prog(frame, fps, 0, s.dur, DOC_EASE);
  const T = Math.max(0.8, Math.min(2.6, s.dur * 0.6));
  const on = clean(s.on_screen);
  const showLabel = (c: typeof CITIES[number]) => cs.includes(c) || ["مكة", "القاهرة", "إسطنبول", "لندن"].includes(c.ar);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: `${focus.x}px ${focus.y}px`, transform: `scale(${z})` }}>
        <Parchment tone={1} seed={"map" + s.shot_id} />
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 12 }).map((_, k) => (<line key={"lo" + k} x1={MX(-5 + k * 5)} x2={MX(-5 + k * 5)} y1={0} y2={1080} stroke={color("sepia_archive")} strokeOpacity={0.12} strokeWidth={1.5} />))}
          {Array.from({ length: 10 }).map((_, k) => (<line key={"la" + k} y1={MY(55 - k * 5)} y2={MY(55 - k * 5)} x1={0} x2={1920} stroke={color("sepia_archive")} strokeOpacity={0.12} strokeWidth={1.5} />))}
          {LAND.map((pts, k) => (<path key={"land" + k} d={poly(pts)} fill={color("sepia_archive")} fillOpacity={0.16} stroke={color("sepia_archive")} strokeOpacity={0.5} strokeWidth={2.5} strokeLinejoin="round" />))}
          <path d={poly(BLACK_SEA)} fill="#EFE3CA" stroke={color("sepia_archive")} strokeOpacity={0.5} strokeWidth={2.5} />
          {/* compass rose */}
          <g transform="translate(260 900)" opacity={0.45}>
            <circle r={70} fill="none" stroke={color("sepia_archive")} strokeWidth={2} />
            <path d="M0 -90 L12 0 L0 90 L-12 0 Z" fill={color("sepia_archive")} />
            <path d="M-90 0 L0 10 L90 0 L0 -10 Z" fill={color("sepia_archive")} opacity={0.6} />
          </g>
          {route && cs.slice(1).map((c, k) => {
            const a = cs[k];
            const x1 = MX(a.lon), y1 = MY(a.lat), x2 = MX(c.lon), y2 = MY(c.lat);
            const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18, my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
            const segT = T / Math.max(1, cs.length - 1);
            const p = prog(frame, fps, 0.2 + k * segT, 0.2 + (k + 1) * segT, DRAW_EASE);
            return <path key={k} d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`} fill="none" stroke={dashed ? color("seal_red") : ROAST} strokeWidth={5} strokeDasharray={dashed ? "16 12" : undefined} pathLength={dashed ? undefined : 1} strokeDashoffset={dashed ? undefined : 1 - p} opacity={dashed ? p : 0.85} strokeLinecap="round" />;
          })}
          {CITIES.filter(showLabel).map((c) => (
            <g key={c.ar} opacity={cs.includes(c) ? 1 : 0.45}>
              <circle cx={MX(c.lon)} cy={MY(c.lat)} r={10} fill={color("ink_deep")} />
              <text x={MX(c.lon) + (c.ar === "لندن" ? 40 : -16)} y={MY(c.lat) - 18} textAnchor={c.ar === "لندن" ? "start" : "end"} fontFamily={headlineFont} fontSize={54} fill={color("ink_deep")} fontWeight={700}>{c.ar}</text>
            </g>
          ))}
          <text x={MX(39)} y={MY(18.5)} fontFamily={handFont} fontSize={30} fill={color("sepia_archive")} opacity={0.6} transform={`rotate(58 ${MX(39)} ${MY(18.5)})`}>البحر الأحمر</text>
          <text x={MX(17)} y={MY(35)} fontFamily={handFont} fontSize={34} fill={color("sepia_archive")} opacity={0.55}>البحر المتوسط</text>
        </svg>
        {cs.map((c, k) => (
          <CoffeeRing key={c.ar} cx={MX(c.lon)} cy={MY(c.lat)} r={64} at={0.25 + k * (T / Math.max(1, cs.length))} opacity={0.85} seed={s.shot_id + c.ar} />
        ))}
      </AbsoluteFill>
      {on && (
        <div style={{ position: "absolute", top: 70, right: 110, padding: "14px 30px", background: "linear-gradient(175deg,#f8f0de,#ecdfc3)", boxShadow: "0 10px 22px rgba(0,0,0,.3)", fontFamily: /\d|[٠-٩]/.test(on) ? monoFont : headlineFont, fontWeight: 700, fontSize: 64, color: color("ink_deep"), direction: "rtl", opacity: prog(frame, fps, 0.4, 0.8), transform: "rotate(-1.5deg)" }}>{on}</div>
      )}
    </AbsoluteFill>
  );
};
const DistrictRings: React.FC<{ s: Shot; id: string }> = ({ s, id }) => {
  const pts = Array.from({ length: 9 }).map((_, k) => ({ x: 260 + random(s.shot_id + "x" + k) * 1400, y: 240 + random(s.shot_id + "y" + k) * 600 }));
  return (
    <AbsoluteFill>
      <PhotoGround s={s} img={IMAGES[id].file} blur={2.5} light={0.55} />
      {pts.map((p, k) => (
        <CoffeeRing key={k} cx={p.x} cy={p.y} r={46 + random(s.shot_id + k) * 30} at={0.15 + k * 0.22} opacity={0.9} seed={s.shot_id + k} />
      ))}
    </AbsoluteFill>
  );
};

/* ───────── timeline ───────── */
const EVENTS = [
  { year: 1450, label: "اليمن · ليلُ الذاكرين" },
  { year: 1511, label: "مكة · المجلس" },
  { year: 1525, label: "مكة · ابن عَرّاق" },
  { year: 1534, label: "القاهرة · الشارع" },
  { year: 1544, label: "منعٌ عثماني" },
  { year: 1554, label: "إسطنبول · أول مقهى" },
  { year: 1633, label: "مراد الرابع" },
  { year: 1652, label: "لندن · أول مقهى" },
  { year: 1675, label: "لندن · الإعلان" },
  { year: 1676, label: "التراجع" },
];
const yearOf = (s: Shot) => {
  const t = western(s.on_screen + " " + s.visual);
  if (/القرن 15|15th/.test(t)) return 1450;
  const m = t.match(/1[4-6]\d\d/g);
  if (!m) return 1511;
  return Number(m[m.length - 1]);
};
const Timeline: React.FC<{ s: Shot }> = ({ s }) => {
  const { color, handFont } = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const full = has(s, "full timeline", "stretches", "1511 → 1675");
  const target = full ? 1676 : yearOf(s);
  const KEY = [1450, 1511, 1554, 1633, 1675];
  const visible = full ? EVENTS.filter((e) => KEY.includes(e.year)) : EVENTS.filter((e) => e.year <= Math.max(target, 1450)).slice(-3);
  const events = visible.map((e, k) => ({ ...e, t: full ? 0.2 + k * Math.min(0.32, (s.dur - 0.8) / visible.length) : k === visible.length - 1 ? 0.35 : 0 }));
  const grey = has(s, "fades to grey");
  const stop = has(s, "stops short");
  return (
    <PaperGround s={s} tone={1} push={0.02}>
      <AbsoluteFill style={{ filter: grey ? `grayscale(${prog(frame, fps, 0.5, 1.4)})` : "none" }}>
        <RedTimeline events={events.length ? events : [{ year: 1511, label: "مكة", t: 0 }]} y={600} bg="none" lineKey="seal_red" textKey="ink_deep" />
      </AbsoluteFill>
      {has(s, "قرن ونصف") && <HandNote text="قرن ونصف" x={1240} y={820} at={1.4} size={62} colorKey="seal_red" seed={s.shot_id} />}
      {grey && <HandNote text="لا دليل" x={760} y={420} at={1.2} size={62} colorKey="seal_red" seed={s.shot_id} />}
      {stop && <div style={{ position: "absolute", left: 220, top: 520, fontFamily: handFont, fontSize: 52, color: color("seal_red"), opacity: prog(frame, fps, 1.2, 1.6), transform: "rotate(-4deg)" }}>١٠ يناير ✗</div>}
      {clean(s.on_screen) && !full && <PaperSlip text={clean(s.on_screen)} y={160} at={0.5} />}
    </PaperGround>
  );
};
const TL: React.FC<{ s: Shot }> = ({ s }) => {
  const id = imageOf(s);
  if (id) return <KB s={{ ...s, on_screen: "-" }} />;
  return <Timeline s={s} />;
};

/** session card (≤1.5 s): laid paper, session number + title, ring soaks in */
const SESSION_N: Record<string, string> = { "الأولى": "١", "الثانية": "٢", "الثالثة": "٣", "الرابعة": "٤", "الخامسة": "٥", "السادسة": "٦" };
const SessionCard: React.FC<{ s: Shot; dur: number }> = ({ s, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { color, headlineFont, bodyFont } = useTheme();
  const on = clean(s.on_screen);
  const [kicker, title] = on.includes("·") ? on.split("·").map((x) => x.trim()) : ["", on];
  const a = prog(frame, fps, 0, 0.35, DOC_EASE);
  const out = prog(frame, fps, dur - 0.2, dur);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <PaperGround s={s} push={0.03}>
        <CoffeeRing cx={960} cy={540} r={330} at={0.05} opacity={0.32} seed={s.shot_id + "sc"} />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 14, direction: "rtl" }}>
          {kicker && <div style={{ fontFamily: bodyFont, fontSize: 44, color: color("sepia_archive"), opacity: a, letterSpacing: 2 }}>{kicker}</div>}
          <div style={{ width: 420 * a, height: 2, background: color("gold") }} />
          <div style={{ fontFamily: headlineFont, fontWeight: 700, fontSize: 140, color: color("ink_deep"), opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>{title}</div>
        </AbsoluteFill>
      </PaperGround>
    </AbsoluteFill>
  );
};

/* ───────── v2 · Focus FX v2 + Cards kit beats (SKILL §4b; plan: phase2/v2_beats.json, checked by scripts/check_v2_density.py) ───────── */
type XY = { x: number; y: number };
type V2B = {
  kind: "swap" | "fp" | "loupe" | "lift" | "sweep" | "deal" | "arch" | "figure" | "quote" | "compare";
  img?: string; imgs?: string[]; bed?: string; filter?: string;
  stops?: { at: number; x: number; y: number; rx?: number; ry?: number }[]; dim?: number; blur?: number; sweep?: boolean;
  path?: { at: number; x: number; y: number }[]; mag?: number; r?: number;
  region?: { x: number; y: number; w: number; h: number }; to?: XY; scale?: number; rot?: number; note?: string; at?: number;
  focusIndex?: number; focusAt?: number; gap?: number;
  name?: string; years?: string; focal?: XY;
  from?: number; value?: number; unit?: string; prefix?: string; countDur?: number;
  text?: string; stress?: string;
  a?: { img: string; note?: string; focal?: XY }; b?: { img: string; note?: string; focal?: XY }; beats?: { at: number; on: "a" | "b" }[];
};
const V2_BEATS = (v2Json as unknown as { beats: Record<string, V2B> }).beats;
const fileOf = (id: string) => {
  const I = IMAGES[id];
  if (!I) throw new Error(`v2 beat references unknown image ${id}`);
  return I.file;
};
/** archive prints get a light sepia so they sit with the paper; AI plates stay as graded */
const toneOf = (id: string, f?: string) => f ?? (IMAGES[id]?.archive ? "sepia(.18) contrast(1.03)" : "");
const Living: React.FC<{ s: Shot; beam?: boolean }> = ({ s, beam = false }) => <DustMotes seed={"v2" + s.shot_id} count={beam ? 38 : 20} opacity={beam ? 0.55 : 0.32} beam={beam} />;
const V2Beat: React.FC<{ s: Shot; b: V2B }> = ({ s, b }) => {
  const on = clean(s.on_screen);
  const bed = (id?: string) => <PhotoBed image={id ? fileOf(id) : bgOf(s)} dur={s.dur} seed={"bed" + s.shot_id} />;
  switch (b.kind) {
    case "swap":
      return <KB s={{ ...s, technique: "KB", assets: b.img! }} />;
    case "sweep": {
      const Base = b.img ? null : RENDER[s.technique] ?? KT;
      return (
        <AbsoluteFill>
          {Base ? <Base s={s} /> : <KB s={{ ...s, technique: "KB", assets: b.img! }} />}
          <LightSweep at={0.3} dur={Math.min(1.8, s.dur * 0.6)} opacity={0.3} />
          <Living s={s} beam />
        </AbsoluteFill>
      );
    }
    case "fp":
      return (
        <AbsoluteFill>
          <FocusPull image={fileOf(b.img!)} dur={s.dur} stops={b.stops!.map((x) => ({ rx: 0.12, ry: 0.2, ...x }))} dim={b.dim ?? 0.45} blur={b.blur ?? 8} filter={toneOf(b.img!, b.filter)} />
          {b.sweep && <LightSweep at={1.2} dur={Math.min(1.8, s.dur * 0.5)} opacity={0.32} />}
          <Living s={s} beam={!!b.sweep} />
          <PaperSlip text={on} />
        </AbsoluteFill>
      );
    case "loupe":
      return (
        <AbsoluteFill>
          <Loupe image={fileOf(b.img!)} dur={s.dur} path={b.path!} mag={b.mag ?? 1.8} r={b.r ?? 200} filter={toneOf(b.img!, b.filter)} />
          <PaperSlip text={on} />
        </AbsoluteFill>
      );
    case "lift":
      return (
        <AbsoluteFill>
          <DetailLift image={fileOf(b.img!)} dur={s.dur} region={b.region!} to={b.to} scale={b.scale} rot={b.rot} at={b.at} note={b.note} seed={"dl" + s.shot_id} filter={toneOf(b.img!, b.filter)} />
          <Living s={s} />
        </AbsoluteFill>
      );
    case "deal":
      return <PhotoDeal dur={s.dur} images={b.imgs!.map(fileOf)} gap={b.gap ?? 0.3} focusIndex={b.focusIndex} focusAt={b.focusAt} seed={"pd" + s.shot_id} />;
    case "arch":
      return <PortraitArch dur={s.dur} image={fileOf(b.img!)} name={b.name!} years={b.years} focal={b.focal} filter={toneOf(b.img!)} seed={"pa" + s.shot_id} ground={<LaidPaper seed={"pa" + s.shot_id} dur={s.dur} tone={0.4} />} />;
    case "figure":
      return <FigureCard dur={s.dur} from={b.from} value={b.value!} unit={b.unit} prefix={b.prefix} note={b.note} at={b.at} countDur={b.countDur} seed={"fc" + s.shot_id} ground={bed(b.bed)} />;
    case "quote": {
      const n = Array.from(b.text!).length;
      return <QuoteSlip dur={s.dur} text={b.text!} stress={b.stress} cps={Math.max(14, Math.min(26, n / Math.max(0.8, s.dur * 0.45)))} seed={"qs" + s.shot_id} ground={bed(b.bed)} />;
    }
    case "compare":
      return (
        <CompareCards dur={s.dur} seed={"cc" + s.shot_id} beats={b.beats}
          a={{ image: fileOf(b.a!.img), note: b.a!.note, focal: b.a!.focal, filter: toneOf(b.a!.img) }}
          b={{ image: fileOf(b.b!.img), note: b.b!.note, focal: b.b!.focal, filter: toneOf(b.b!.img) }}
          ground={bed(b.bed)} />
      );
  }
};

const RENDER: Record<string, React.FC<{ s: Shot }>> = { KB, PX, HL, KT, ARC, LOG, PC, MAP, TL, STOCK: KB };

/* ───────── one shot ───────── */
const ShotView: React.FC<{ s: Shot; idx: number; v2?: boolean }> = ({ s, idx, v2 = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beat = v2 ? V2_BEATS[s.shot_id] : undefined;
  const R: React.FC<{ s: Shot }> = beat ? ({ s: x }) => <V2Beat s={x} b={beat} /> : RENDER[s.technique] ?? KT;
  const card = assetList(s).includes("B07");
  const cardDur = card ? Math.min(1.5, s.dur * 0.45) : 0;
  const body = s.dur - cardDur;
  const bodyShot = card ? { ...s, dur: body, on_screen: s.technique === "TL" && /الجلسة|الحكم/.test(s.on_screen) ? "-" : s.on_screen } : s;
  const fadeIn = idx === 0 ? 1 : interpolate(frame, [0, 3], [0.7, 1], { extrapolateRight: "clamp" });
  const irisClose = has(s, "RingIris closes");
  const irisK = irisClose ? prog(frame, fps, s.dur - 1.1, s.dur - 0.05, DOC_EASE) : 0;
  const irisR = 1250 * (1 - irisK) + 40 * irisK;
  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <AbsoluteFill style={irisClose && irisK > 0 ? { clipPath: `circle(${irisR}px at 1110px 600px)` } : undefined}>
        <Sequence from={Math.round(cardDur * fps)} layout="none">
          <R s={bodyShot} />
        </Sequence>
      </AbsoluteFill>
      {irisClose && irisK > 0 && <CoffeeRing cx={1110} cy={600} r={irisR} opacity={0.85} seed="irisE2" />}
      {card && frame < cardDur * fps && <SessionCard s={s} dur={cardDur} />}
    </AbsoluteFill>
  );
};

/** torn-paper transitions on chapter boundaries (motivated: a new session of the trial opens) */
const WIPES = SHOTS.flatMap((s, i) => (i > 0 && s.chapter !== SHOTS[i - 1].chapter ? [{ at: s.start, seed: s.shot_id, dir: (i % 2 ? -1 : 1) as 1 | -1 }] : []));

export const E2Final: React.FC<{ brand: Brand; audio?: string; v2?: boolean }> = ({ brand, audio = "", v2 = false }) => {
  const { fps, width, height } = useVideoConfig();
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {SHOTS.map((s, i) => {
          const from = Math.round(s.start * fps);
          const to = i + 1 < SHOTS.length ? Math.round(SHOTS[i + 1].start * fps) : Math.round(E2_DURATION_S * fps);
          return (
            <Sequence key={s.shot_id} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.shot_id} L${s.script_line} ${s.technique}`}>
              <ShotView s={{ ...s, dur: (to - from) / fps, i }} idx={i} v2={v2} />
            </Sequence>
          );
        })}
        {WIPES.map((w) => (
          <Sequence key={"w" + w.seed} from={Math.max(0, Math.round((w.at - 0.3) * fps))} durationInFrames={Math.round(0.6 * fps)} name={`wipe ${w.seed}`}>
            <TornWipe dur={0.6} dir={w.dir} seed={w.seed} />
          </Sequence>
        ))}
        <FilmLook grain={0.3} vignette={0.22} />
        {audio && <Audio src={staticFile(audio)} />}
      </AbsoluteFill>
    </ThemeProvider>
  );
};
