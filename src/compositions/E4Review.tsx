import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { ThemeProvider } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook } from "../components/doc";
import linesJson from "../../episode/E4_WHAT_THE_SAND_KEEPS/edit/lines_edit_v1.json";
import {
  Fig, MapView, TextCard, Statement, Varnish, Cliff, Trench, Osl, DatesCard, Fauna, Playa, Timeline, Finds, Footprints, TwoCol,
  TitleCard, SourceCard, FadeOut, Kicker, Slip, Credit, SITES, NEFUD, RUB, ar, type Pin,
} from "./e4/E4Kit";

/**
 * E4 «ما الذي تحفظه الرمال؟» — REVIEW CUT v1 (2026-12-20). Owner: «كمل وابدأ المونتاج».
 * Picture is cut to the approved voice-03 narration v2.2 (lines 1–55), plus one 1.7 s title gap after line 10
 * (the script's ≤ 2 s chapter card). Clock = episode/E4_WHAT_THE_SAND_KEEPS/edit/lines_edit_v1.json
 * (Whisper word times of the delivered VO, shifted +1.7 s after 80.5 s).
 * Visual sources: Guagnin et al. 2025 figures (CC BY 4.0, credited on screen; best copies reachable from the sandbox,
 * ≤ 2000 px — to be replaced by the full-size files before any 1080p master), Natural Earth map, own diagrams.
 * No generated images, no generated light, no religious text, no logo/end card: last image = Fig. 3A (fallback
 * for the morning-light photo), hold, fade to black.
 */

type L = { n: number; s: number; e: number; w: [string, number][] };
const LINES = (linesJson as unknown as { lines: L[]; vo_end: number }).lines;
export const E4_VO_END_S = (linesJson as unknown as { vo_end: number }).vo_end;
export const E4_DURATION_S = E4_VO_END_S + 4.6; // last image hold + fade to black (no end screen)
const LS = (n: number) => (n === 11 ? 82.62 : n === 1 ? 0 : LINES[n - 1].s);
const T = (n: number, off = 0) => LS(n) + off;

const F = "projects/E4_WHAT_THE_SAND_KEEPS/fig/";
// v2 (owner notes 2026-12-20): every figure is now cut from the PUBLISHER's full-size files
// (fig/publisher/41467_2025_63417_Fig{2,3}_HTML.png, 1750 px, fetched from media.springernature.com; sha256 in
// fig/publisher/SHA256SUMS.txt). Same regions as the v1 copies (matched by template search), panel letters trimmed.
const IMG = {
  f2: F + "S01_Fig2_PUB.jpg", f2b: F + "S01_Fig2B_PUB.jpg", f2c: F + "S01_Fig2C_PUB.jpg", f2d: F + "S01_Fig2D_PUB.jpg",
  f3: F + "S01_Fig3_PUB.jpg", f3a: F + "S01_Fig3A_PUB.jpg", f3b: F + "S01_Fig3B_PUB.jpg",
  f3cFull: F + "S01_Fig3C_full_PUB.jpg", f3cR: F + "S01_Fig3C_right_PUB.jpg",
};
const A3 = 793 / 609; // Fig. 3A/3B publisher panels: show whole (v1's 16:9 box cut the trenches off the bottom)
const NG = "المصدر: National Geographic (تصريحات خبراء من خارج الفريق)";

type Shot = { t: number; el: (dur: number) => React.ReactNode; name: string };
const S = (t: number, name: string, el: (dur: number) => React.ReactNode): Shot => ({ t, name, el });

const MISMA_PIN: Pin = { ll: SITES.misma, label: "جبال المِسْمى", sub: "الحافة الجنوبية للنفود · منطقة حائل", at: 0.5, main: true };
const ARABIA = { lon: 45, lat: 24, z: 0.95 };
const NORTH = { lon: 40.6, lat: 27.9, z: 3.2 };
const CONTEXT_PINS = (at: number[]): Pin[] => [
  { ll: SITES.misma, label: "① المِسْمى وعرنان", sub: "آثار نشاط بشري تعود لنحو ١٢ ألف سنة", at: at[0], main: true, side: "r", dy: 40 }, // v2: activity date only — not the engravings
  { ll: SITES.alathar, label: "② الأثر · غرب النفود", sub: "≈ ١١٢–١٢١ ألف سنة · آثار أقدام", at: at[1], side: "l" },
  { ll: SITES.kam, label: "③ خل عميشان · النفود", sub: "≈ ٤٠٠ ألف سنة فما بعد · أدوات وعظام فرس نهر", at: at[2], side: "r", dy: -110 },
  { ll: SITES.rubLake, label: "④ الربع الخالي", sub: "≈ ٩ آلاف سنة · بحيرة (دون آثار بشرية في الدراسة)", at: at[3], side: "l" },
];

const SHOTS: Shot[] = [
  /* ── المقدمة ── */
  S(T(1), "L1 panel first frame", (d) => <Fig img={IMG.f3cR} dur={d} a={{ x: 0.55, y: 0.45, z: 1.18 }} b={{ x: 0.5, y: 0.5, z: 1.0 }} />),
  S(T(1, 3.6), "L1 map pin", (d) => <MapView dur={d} a={ARABIA} b={NORTH} pins={[{ ...MISMA_PIN, at: 2.4 }]} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: 1.2 }]} />),
  S(T(2), "L2 panel full", (d) => <Fig img={IMG.f3cFull} dur={d} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.42, y: 0.5, z: 1.08 }}>
    <Slip y={810} lines={[{ text: "اللوحة JMI18 · ١٩ جملًا و٣ حمير برية في التتبّع، وجملٌ آخر على قطعة منهارة = ٢٣", at: 0.6, size: 34 }]} />
  </Fig>),
  S(T(2, 4.7), "L2 one camel size", (d) => <Fig img={IMG.f3cR} dur={d} a={{ x: 0.4, y: 0.3, z: 1.5 }} b={{ x: 0.45, y: 0.3, z: 1.62 }}>
    <Slip y={830} w={700} lines={[{ text: `طول الحيوان ${ar("1.7")}–${ar("2.6")} م`, at: 0.5 }]} />
  </Fig>),
  S(T(3), "L3 two phases", (d) => <Fig img={IMG.f3cR} dur={d} a={{ x: 0.74, y: 0.32, z: 1.45 }} b={{ x: 0.66, y: 0.36, z: 1.3 }}>
    <Slip y={770} w={1180} lines={[
      { text: `الأبيض: طبيعي (${ar("1.7")}–${ar("1.9")} م)`, at: 0.4 },
      { text: `الأزرق: مرحلة لاحقة (${ar("2.15")}–${ar("2.6")} م)`, at: 1.8 },
    ]} />
  </Fig>),
  S(T(4), "L4 cliff heights", (d) => <Cliff dur={d} marksAt={0.6} lenAt={2.8} />),
  S(T(4, 5.6), "L4 seen from ground", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.5, y: 0.6, z: 1.0 }} b={{ x: 0.52, y: 0.4, z: 1.12 }}>
    <Slip y={880} w={900} lines={[{ text: `تُرى من الأرض نحو ساعة ونصف صباحًا`, at: 0.5 }]} />
  </Fig>),
  S(T(5), "L5 ledge photo", (d) => <Fig img={IMG.f3b} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.4, y: 0.55, z: 1.15 }}>
    <Slip y={880} w={760} lines={[{ text: `الحافة: ${ar("30")}–${ar("50")} سم`, at: 0.8 }]} />
  </Fig>),
  S(T(5, 6.0), "L5 ledge + drone", (d) => <Cliff dur={d} marksAt={0} lenAt={0} ledgeAt={0.2} droneAt={2.2} zoomLedge={0.1} />),
  S(T(6), "L6 panel dim", (d) => <Fig img={IMG.f3cFull} dur={d} a={{ x: 0.5, y: 0.5, z: 1.05 }} b={{ x: 0.55, y: 0.5, z: 1.14 }} dim={0.25} />),
  S(T(7), "L7 question", (d) => <Statement dur={d} img={IMG.f3cFull} text="كيف عرف الباحثون؟" second={{ text: "بشرٌ هنا قبل نحو ١٢ ألف سنة", at: 1.6 }} credit="الصورة: Guagnin et al. 2025, Nature Communications — CC BY 4.0" />),
  S(T(8), "L8 foot of the cliff", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.66, y: 0.78, z: 1.5 }} />),
  S(T(9), "L9 three tags", (d) => <TextCard dur={d} title="سؤالنا اليوم" titleAt={0.9} lines={[
    { text: "ما الذي قِيس فعلًا", at: LINES[8].w[7][1] - LS(9), tag: "m" },
    { text: "ما الذي قدّره الباحثون", at: LINES[8].w[13][1] - LS(9), tag: "e" },
    { text: "أين ما زال الجواب مفتوحًا", at: LINES[8].w[15][1] - LS(9), tag: "o" },
  ]} />),
  S(T(10), "L10 Arnaan camel", (d) => <Fig img={IMG.f2b} dur={d} fit="contain" maxW={1280} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.45, y: 0.42, z: 1.12 }} />),
  S(T(10, 4.4), "L10 ibex/aurochs", (d) => <Fig img={IMG.f2c} dur={d} a={{ x: 0.5, y: 0.5, z: 1.02 }} b={{ x: 0.6, y: 0.45, z: 1.12 }} />),
  S(80.35, "TITLE", (d) => <TitleCard dur={d} />),

  /* ── الدليل الأول ── */
  S(T(11), "L11 rock surface", (d) => <Fig img={IMG.f2b} dur={d} fit="contain" maxW={1280} a={{ x: 0.3, y: 0.7, z: 1.5 }} b={{ x: 0.36, y: 0.64, z: 1.62 }}><Kicker text="الدليل الأول: الطبقة الداكنة على الصخر" /></Fig>),
  S(T(11, 5.6), "L11 varnish 1", (d) => <Varnish dur={d} engraveAt={99} returnAt={99} />),
  S(T(12), "L12 varnish 2-3", (d) => <Varnish dur={d} engraveAt={0.3} returnAt={LINES[11].w[9][1] - LS(12)} returnDur={5} />),
  S(T(13), "L13 lines re-darkened", (d) => <Fig img={IMG.f2c} dur={d} a={{ x: 0.45, y: 0.55, z: 1.4 }} b={{ x: 0.52, y: 0.5, z: 1.25 }} />),
  S(T(13, 6.2), "L13 Jubbah Shuwaymis map", (d) => <MapView dur={d} a={{ lon: 40.6, lat: 27.6, z: 3.0 }} b={{ lon: 40.6, lat: 27.6, z: 3.4 }} pins={[
    { ll: SITES.misma, label: "المِسْمى", at: 0.2, main: true },
    { ll: SITES.jubbah, label: "جُبّة", at: 0.8, side: "l" },
    { ll: SITES.shuwaymis, label: "الشويمس", at: 1.6, side: "l" },
  ]} />),
  S(T(13, 12.6), "L13 8000 estimate", (d) => <TextCard dur={d} align="center" lines={[
    { text: "≈ ٨٬٠٠٠ سنة", at: 0.3, size: 120, bold: true },
    { text: "لعودة الطبقة الداكنة كاملة", at: 0.9, size: 52 },
    { text: "تقدير من دراسات سابقة على ورنيش الصخور", at: 1.6, tag: "e", size: 40 },
  ]} credit="Guagnin et al. 2025 (استنادًا إلى دراسات جُبّة والشويمس)" />),
  S(T(14), "L14 indicator not a date", (d) => <Statement dur={d} text="مؤشر على القِدَم" second={{ text: "لا تاريخ دقيق", at: 1.4 }} />),
  S(T(14, 5.0), "L14 go dig", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.6, y: 0.75, z: 1.3 }} b={{ x: 0.66, y: 0.82, z: 1.55 }} />),

  /* ── الدليل الثاني ── */
  S(T(15), "L15 map Misma–Arnaan", (d) => <MapView dur={d} a={{ lon: 41.1, lat: 28.0, z: 7 }} b={{ lon: 41.1, lat: 28.0, z: 8 }} pins={[
    { ll: SITES.misma, label: "المِسْمى", at: 0.3, main: true, side: "r" },
    { ll: SITES.arnaan, label: "جبل عرنان", at: 1.6, side: "l" },
  ]} scale={{ at: 3.0, km: 30, from: SITES.misma, to: SITES.arnaan, label: "نطاق ≈ ٣٠ كم" }} />),
  S(T(15, 0.01), "L15 kicker", (d) => <AbsoluteFill><Kicker text="الدليل الثاني: ما تحت أرجل الجمال" hold={3.4} /></AbsoluteFill>),
  S(T(15, 6.0), "L15 Misma not dated", (d) => <Fig img={IMG.f3cFull} dur={d} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.5, y: 0.45, z: 1.07 }}>
    <Slip y={820} w={820} lines={[{ text: "لوحة المِسْمى: لم تُؤرَّخ مباشرة", at: 0.3, tag: "o" }]} />
  </Fig>),
  S(T(16), "L16 Arnaan panels", (d) => <Fig img={IMG.f2} dur={d} fit="contain" maxW={1160} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.7, y: 0.28, z: 1.35 }}>
    <Slip y={900} w={520} lines={[{ text: "جبل عرنان", at: 0.3 }]} />
  </Fig>),
  S(T(16, 5.0), "L16 trench cut", (d) => <Trench dur={d} cut={0.6} />),
  S(T(17), "L17 sand covers legs", (d) => <Trench dur={d} cut={0} fill={0.4} label={[{ text: "الأجزاء السفلى من الجملين تحت طبقات الرمل", at: 1.6 }]} />),
  S(T(17, 5.6), "L17 engraving older than layers", (d) => <Trench dur={d} cut={0} fill={-5} label={[{ text: "النقش كان موجودًا قبل تراكم الرمل فوقه", at: 0.4 }]} zoom={{ at: 0, x: 800, y: 700, z: 1.25 }} />),
  S(T(18), "L18 tools", (d) => <Trench dur={d} cut={0} fill={-5} tools={0.6} label={[{ text: "طبقة أعمق: عشرات الأدوات الحجرية", at: 0.5 }]} zoom={{ at: 0.2, x: 800, y: 870, z: 1.5 }} />),
  S(T(18, 6.0), "L18 hammerstone", (d) => <Finds dur={d} items={[{ kind: "tool", label: "حجر بحجم الكف · آثار طرق متكرر", at: 0.4 }]} title="أداة تصلح للنقر على الحجر الرملي" />),
  S(T(19), "L19 OSL explainer", (d) => <Osl dur={d} buryAt={2.4} labAt={LINES[18].w[10][1] - LS(19)} />),
  S(T(20), "L20 OSL dates", (d) => <DatesCard dur={d} items={[
    { label: "تألق ضوئي · عرنان", v: 12.2, err: 1.4, at: LINES[19].w[1][1] - LS(20) },
    { label: "تألق ضوئي · عرنان", v: 12.8, err: 1.1, at: LINES[19].w[7][1] - LS(20) },
  ]} foot={{ text: "هامش الخطأ يتجاوز ألف سنة لكلٍّ منهما", at: LINES[19].w[12][1] - LS(20) }} />),
  S(T(21), "L21 hearth trench", (d) => <Trench dur={d} cut={0} fill={-5} tools={-5} hearth={0.6} label={[{ text: "خندق ثانٍ: موقد صغير", at: 1.0 }]} />),
  S(T(21, 6.0), "L21 C14 date", (d) => <DatesCard dur={d} items={[
    { label: "تألق ضوئي", v: 12.2, err: 1.4, at: -1 }, { label: "تألق ضوئي", v: 12.8, err: 1.1, at: -1 },
    { label: "كربون مشع · الموقد", v: 11.44, err: 0.18, at: 0.6, c14: true },
  ]} />),
  S(T(22), "L22 measured vs estimated", (d) => <TextCard dur={d} title="انتبه إلى الفرق" titleAt={0.8} lines={[
    { text: "ما قِيس = عمر الرمل والموقد والأدوات ← وجود البشر", at: LINES[21].w[5][1] - LS(22), tag: "m", size: 50 },
    { text: "ما قُدّر = زمن النقش نفسه", at: LINES[21].w[16][1] - LS(22), tag: "e", size: 50 },
  ]} />),
  S(T(23), "L23 buried legs", (d) => <Fig img={IMG.f2b} dur={d} fit="contain" maxW={1280} a={{ x: 0.5, y: 0.75, z: 1.35 }} b={{ x: 0.5, y: 0.85, z: 1.5 }}>
    <Slip y={880} w={780} lines={[{ text: "أما تاريخ النقش… فاستنتاج", at: 0.3, tag: "e" }]} />
  </Fig>),
  S(T(23, 5.4), "L23 no other engravings 200 m", (d) => <Trench dur={d} cut={0} fill={-5} tools={-5} ring={0.4} label={[{ text: "أرجل مدفونة · الأداة تحتها", at: 0.2 }, { text: "لا نقوش أخرى في محيط ٢٠٠ م", at: 1.8 }]} />),
  S(T(23, 12.4), "L23 at least one camel", (d) => <TextCard dur={d} align="center" lines={[
    { text: "جمل واحد على الأقل", at: 0.2, size: 96, bold: true },
    { text: "نُقش في زمن هذه الإقامة", at: 0.9, size: 56 },
    { text: "ترجيح الباحثين", at: 1.5, tag: "e", size: 40 },
  ]} />),
  S(T(24), "L24 alternative", (d) => <TextCard dur={d} title="احتمال لا يمكن استبعاده" titleAt={0.3} lines={[
    { text: "أن تكون الأداة جاءت من لوحة أخرى في الجبل نفسه", at: 1.6, tag: "o", size: 52 },
  ]} credit="Guagnin et al. 2025" />),
  S(T(24, 6.2), "L24 other panels", (d) => <Fig img={IMG.f2} dur={d} fit="contain" maxW={1160} a={{ x: 0.3, y: 0.7, z: 1.3 }} b={{ x: 0.7, y: 0.7, z: 1.3 }} />),
  S(T(25), "L25 outside experts", (d) => <TextCard dur={d} title="خبراء من خارج الفريق" titleAt={0.3} lines={[
    { text: "تحديد اللحظة الدقيقة للنقش غير ممكن من هذه الأدلة وحدها", at: 1.4, tag: "o", size: 50 },
  ]} credit={NG} />),

  /* ── الدليل الثالث ── */
  S(T(26), "L26 Levant arrow", (d) => <MapView dur={d} a={{ lon: 39.5, lat: 29.0, z: 2.0 }} b={{ lon: 39.0, lat: 29.6, z: 2.15 }} pins={[{ ...MISMA_PIN, label: "المِسْمى وعرنان", sub: undefined, at: 0.2 }]} routes={[{ from: SITES.misma, to: SITES.levant, at: 2.6, label: "تشابه في الأدوات يشير إلى اتصال محتمل", dashed: true, arrow: false, curve: 0.15, ldx: 250, ldy: 10 }]} />), // v2: possible contact, not a known route
  S(T(26, 0.01), "L26 kicker", (d) => <AbsoluteFill><Kicker text="الدليل الثالث: من كانوا؟" /></AbsoluteFill>),
  S(T(26, 6.4), "L26 point icon", (d) => <Finds dur={d} items={[{ kind: "point", label: "رأس مقذوف من نوع «الخيام»", at: 0.3 }]} />),
  S(T(27), "L27 beads pigment grinding", (d) => <Finds dur={d} items={[
    { kind: "bead", label: "خرز قرصي من الحجر الأخضر", at: 0.1 },
    { kind: "pigment", label: "صبغ أخضر من خام النحاس", at: LINES[26].w[6][1] - LS(27) },
    { kind: "grind", label: "حجارة طحن", at: LINES[26].w[12][1] - LS(27) },
  ]} />),
  S(T(28), "L28 shell bead", (d) => <Finds dur={d} items={[{ kind: "shell", label: "خرز من صدف بحري", at: 0.2 }]} />),
  S(T(28, 3.6), "L28 Red Sea arrow", (d) => <MapView dur={d} a={{ lon: 39.2, lat: 27.2, z: 2.6 }} b={{ lon: 39.0, lat: 27.0, z: 2.75 }} pins={[{ ll: SITES.misma, label: "المِسْمى وعرنان", at: 0.1, main: true, side: "r" }]} routes={[{ from: SITES.redSea, to: SITES.misma, at: 0.8, label: "البحر الأحمر: أكثر من ٣٢٠ كم", dashed: true, arrow: false, curve: 0.12, ldx: 60, ldy: 120 }]} />), // v2: a distance, not a route
  S(T(29), "L29 mobile groups", (d) => <MapView dur={d} a={{ lon: 39.2, lat: 28.6, z: 2.0 }} b={{ lon: 39.2, lat: 28.6, z: 1.9 }} pins={[{ ll: SITES.misma, label: "جماعات تتنقّل", at: 0.1, main: true, side: "r" }]} routes={[
    { from: SITES.redSea, to: SITES.misma, at: -2, dashed: true, arrow: false, curve: 0.12 }, { from: SITES.misma, to: SITES.levant, at: 1.5, dashed: true, arrow: false, curve: 0.15 },
  ]} />),
  S(T(29, 5.8), "L29 neighbours", (d) => <Fig img={IMG.f2} dur={d} fit="contain" maxW={1160} a={{ x: 0.5, y: 0.5, z: 1.05 }} b={{ x: 0.5, y: 0.5, z: 1.0 }} />),

  /* ── الدليل الرابع ── */
  S(T(30), "L30 playa behind the spur", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.75, y: 0.55, z: 1.25 }}>
    <Kicker text="الدليل الرابع: الماء" />
    <Slip y={880} w={980} lines={[{ text: "رواسب بحيرة موسمية حُفرت خلف هذا النتوء", at: 2.2 }]} />
  </Fig>),
  S(T(30, 6.6), "L30 basin", (d) => <Playa dur={d} cycles={false} caption="قيعان بحيرات صغيرة جافة قرب النقوش" capAt={0.6} />),
  S(T(31), "L31 water returns", (d) => <Timeline dur={d} humidAt={99} waterAt={0.6} />),
  S(T(31, 7.4), "L31 after hyper-arid", (d) => <Statement dur={d} text="بعد جفاف شديد" second={{ text: "عاد الماء السطحي", at: 1.2, color: "#36667A" }} />),
  S(T(32), "L32 seasonal", (d) => <Playa dur={d} caption="موسمية: تمتلئ ثم تجف · مناخ جاف أو شبه جاف" capAt={0.4} />),
  S(T(33), "L33 fauna", (d) => <Fauna dur={d} at={0.5} />),
  S(T(33, 9.0), "L33 dry-adapted", (d) => <Fig img={IMG.f2c} dur={d} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.42, y: 0.45, z: 1.12 }}>
    <Slip y={860} w={720} lines={[{ text: "حيوانات تحتمل الجفاف", at: 1.0 }]} />
  </Fig>),
  S(T(34), "L34 rut neck", (d) => <Fig img={IMG.f2b} dur={d} fit="contain" maxW={1280} a={{ x: 0.3, y: 0.4, z: 1.4 }} b={{ x: 0.24, y: 0.35, z: 1.6 }}>
    <Slip y={860} w={860} lines={[{ text: "عنق منتفخ وفرو شتوي = موسم التزاوج", at: 0.8 }]} />
  </Fig>),
  S(T(34, 6.6), "L34 winter rain", (d) => <TextCard dur={d} align="center" lines={[
    { text: "التزاوج اليوم = موسم الأمطار الشتوية", at: 0.2, size: 60 },
    { text: "فالمطر قبل ١٢ ألف سنة كان شتويًا أيضًا", at: 2.2, size: 60, bold: true },
    { text: "ترجيح الباحثين", at: 3.0, tag: "e", size: 40 },
  ]} />),
  S(T(34, 13.2), "L34 kneeling camel", (d) => <Fig img={IMG.f2} dur={d} fit="contain" maxW={1160} a={{ x: 0.25, y: 0.25, z: 1.6 }} b={{ x: 0.25, y: 0.28, z: 1.75 }} />),
  S(T(35), "L35 high cliff", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.45, y: 0.3, z: 1.3 }} b={{ x: 0.5, y: 0.45, z: 1.0 }}>
    <Slip y={880} w={1000} lines={[{ text: "علامات على أماكن الماء وطرق الوصول إليها؟", at: 3.0, tag: "e" }]} />
  </Fig>),
  S(T(36), "L36 not a green paradise", (d) => <Statement dur={d} text="لم تكن جنةً خضراء" second={{ text: "أرض جافة… وماءٌ يأتي ويذهب", at: LINES[35].w[5][1] - LS(36) }} />),

  /* ── ما الذي تغيّر ── */
  S(T(37), "L37 before this study", (d) => <Fig img={IMG.f2} dur={d} fit="contain" maxW={1160} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.5, y: 0.5, z: 1.06 }} dim={0.35} />),
  S(T(37, 5.2), "L37 timeline gap", (d) => <Timeline dur={d} humidAt={99} gapAt={LINES[36].w[11][1] - LS(37) - 5.2} />),
  S(T(37, 0.01), "L37 kicker", (d) => <AbsoluteFill><Kicker text="ما الذي تغيّر في فهمنا" dark={false} /></AbsoluteFill>),
  S(T(38), "L38 abandonment?", (d) => <Timeline dur={d} gapAt={-5} qAt={0.6} humidAt={LINES[37].w[14][1] - LS(38)} />),
  S(T(39), "L39 source", (d) => <SourceCard dur={d} />), // v2: journal + date only (DOI → video description), short
  S(LINES[38].w[12][1], "L39 team (Fig. 2D)", (d) => <Fig img={IMG.f2d} dur={d} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.45, y: 0.5, z: 1.1 }} />),
  S(T(40), "L40 filled gap", (d) => <Timeline dur={d} gapAt={-5} humidAt={-5} dotAt={1.0} />),

  /* ── أقدم من ذلك ── */
  S(T(41), "L41 wide map", (d) => <MapView dur={d} a={ARABIA} b={{ lon: 42, lat: 25, z: 1.35 }} pins={CONTEXT_PINS([1.5, 99, 99, 99])} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: 0.4 }]} />),
  S(T(41, 0.01), "L41 kicker", (d) => <AbsoluteFill><Kicker text="أقدم من ذلك… لكنها ليست القصة نفسها" /></AbsoluteFill>),
  S(T(42), "L42 Alathar pin", (d) => <MapView dur={d} a={{ lon: 40, lat: 27.8, z: 2.6 }} b={{ lon: 39.6, lat: 27.8, z: 2.8 }} pins={CONTEXT_PINS([-5, 1.2, 99, 99])} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: -5 }]} />),
  S(T(42, 7.0), "L42 footprints", (d) => <Footprints dur={d} />),
  S(T(42, 14.0), "L42 age", (d) => <TextCard dur={d} align="center" lines={[
    { text: "بين ١١٢ و١٢١ ألف سنة", at: 0.3, size: 100, bold: true },
    { text: "الأثر · غرب النفود · آثار أقدام", at: 1.0, size: 48 },
  ]} credit="Stewart et al. 2020, Science Advances" />),
  S(T(43), "L43 KAM pin", (d) => <MapView dur={d} a={{ lon: 39.8, lat: 27.9, z: 2.8 }} b={{ lon: 40.0, lat: 27.9, z: 3.0 }} pins={CONTEXT_PINS([-5, -5, 0.8, 99])} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: -5 }]} />),
  S(T(43, 7.0), "L43 400 ka", (d) => <TextCard dur={d} align="center" lines={[
    { text: "≈ ٤٠٠ ألف سنة فما بعد", at: 0.2, size: 100, bold: true },
    { text: "طبقات بحيرات قديمة · أدوات · عظام أفراس نهر", at: 0.9, size: 46 },
  ]} credit="Groucutt et al. 2021, Nature" />),
  S(T(44), "L44 not one civilisation", (d) => <MapView dur={d} a={{ lon: 41, lat: 26.5, z: 1.6 }} b={{ lon: 41, lat: 26.5, z: 1.5 }} pins={CONTEXT_PINS([-5, -5, -5, 99])} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: -5 }]} ribbon={{ text: "أماكن مختلفة · فترات مختلفة · ليست حضارة واحدة", at: 1.0 }} />),
  S(T(45), "L45 Rub' al Khali lake", (d) => <MapView dur={d} a={{ lon: 44, lat: 24, z: 1.1 }} b={{ lon: 45, lat: 23, z: 1.3 }} pins={CONTEXT_PINS([-5, -5, -5, 2.0])} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: -5 }, { c: RUB.c, rx: RUB.rx, ry: RUB.ry, text: "الربع الخالي", at: 0.8, hi: true }]} />),
  S(T(45, 8.0), "L45 later, elsewhere", (d) => <TextCard dur={d} align="center" lines={[
    { text: "بحيرة كبيرة قبل نحو ٩ آلاف سنة", at: 0.2, size: 76, bold: true },
    { text: "بعد نقوش النفود بنحو ٣ آلاف عام", at: 1.6, size: 52 },
    { text: "في جنوب الجزيرة · على بُعد مئات الكيلومترات", at: 4.0, size: 52 },
  ]} credit="Zaki et al. 2025" />),
  S(T(45, 15.0), "L45 distance", (d) => <MapView dur={d} a={{ lon: 45, lat: 23.5, z: 1.25 }} b={{ lon: 45, lat: 23.5, z: 1.2 }} pins={CONTEXT_PINS([-5, -5, -5, -5])} routes={[{ from: SITES.misma, to: SITES.rubLake, at: 0.3, dashed: true, arrow: false, curve: 0.05 }]} regions={[{ c: RUB.c, rx: RUB.rx, ry: RUB.ry, text: "الربع الخالي", at: -5 }]} />),
  S(T(46), "L46 needs fieldwork", (d) => <TextCard dur={d} title="البحيرة الكبرى نفسها" titleAt={0.2} lines={[
    { text: "ما زالت تحتاج تحققًا ميدانيًا أكثر — بحسب باحثيها", at: 1.0, tag: "o", size: 50 },
  ]} credit="Zaki et al. 2025" />),

  /* ── الخاتمة ── */
  S(T(47), "L47 the question again", (d) => <Statement dur={d} img={IMG.f3cFull} text="كيف عرفنا؟" second={{ text: "بشرٌ هنا قبل نحو ١٢ ألف سنة", at: 2.2 }} credit="الصورة: Guagnin et al. 2025, Nature Communications — CC BY 4.0" />),
  S(T(48), "L48 recap: not the engraving alone", (d) => <Fig img={IMG.f3cR} dur={d} a={{ x: 0.5, y: 0.4, z: 1.2 }} b={{ x: 0.5, y: 0.45, z: 1.1 }} dim={0.15} />),
  S(LINES[47].w[7][1], "L48 recap sand layer", (d) => <Osl dur={d} buryAt={0.2} labAt={1.6} />),
  S(LINES[47].w[16][1], "L48 recap hearth", (d) => <Trench dur={d} cut={0} fill={-5} tools={-5} hearth={-5} />),
  S(LINES[47].w[19][1], "L48 recap tool", (d) => <Trench dur={d} cut={0} fill={-5} tools={-5} zoom={{ at: 0, x: 800, y: 870, z: 1.6 }} />),
  S(LINES[47].w[25][1], "L48 recap playa", (d) => <Playa dur={d} />),
  S(T(49), "L49 activity not each engraving", (d) => <TextCard dur={d} title="ما الذي تؤرّخه الأدلة؟" titleAt={0.4} lines={[
    { text: "نشاط البشر قرب النقوش", at: LINES[48].w[6][1] - LS(49), tag: "m", size: 58 },
    { text: "لا كلّ نقش بعينه", at: LINES[48].w[10][1] - LS(49), tag: "o", size: 58 },
    { text: "جمل واحد على الأقل نُقش في ذلك الزمن", at: LINES[48].w[16][1] - LS(49), tag: "e", size: 50 },
  ]} />),
  S(T(50), "L50 separate windows, water", (d) => <MapView dur={d} a={{ lon: 43, lat: 25, z: 1.25 }} b={{ lon: 43, lat: 25, z: 1.2 }} pins={CONTEXT_PINS([-5, -5, -5, -5])} regions={[{ c: NEFUD.c, rx: NEFUD.rx, ry: NEFUD.ry, text: "النفود", at: -5 }, { c: RUB.c, rx: RUB.rx, ry: RUB.ry, text: "الربع الخالي", at: -5 }]} ribbon={{ text: "فترات متباعدة · وفي كل مرة: الماء", at: 1.2 }} />),
  S(T(51), "L51 proves / does not", (d) => <TwoCol dur={d} yes={[
    { text: "بشر قرب النقوش قبل ≈ ١٢ ألف سنة", at: 0.2 }, { text: "وجود متقطع مرتبط بالماء", at: 0.6 },
  ]} no={[
    { text: "مدينة مدفونة", at: LINES[50].w[5][1] - LS(51) },
    { text: "شوارع", at: LINES[50].w[17][1] - LS(51) },
    { text: "مبانٍ", at: LINES[50].w[19][1] - LS(51) },
  ]} />),
  S(T(52), "L52 transect", (d) => <MapView dur={d} a={{ lon: 50, lat: 21, z: 1.7 }} b={{ lon: 50, lat: 21, z: 1.85 }} regions={[{ c: RUB.c, rx: RUB.rx, ry: RUB.ry, text: "الربع الخالي", at: -5 }]} transect={{ at: 2.0, pts: [[44.2, 18.6], [47.5, 19.6], [50.5, 20.6], [53.8, 21.9], [55.6, 22.6]], label: "مسار المسح ≈ ١٥٠٠ كم (تقريبي)" }} />),
  S(T(52, 8.4), "L52 55/125 · 0 tools", (d) => <TextCard dur={d} align="center" lines={[
    { text: "٥٥ / ١٢٥ موقعًا: رواسب بحيرات قديمة", at: 0.2, size: 66, bold: true },
    { text: "٠ أدوات حجرية", at: 1.6, size: 96, bold: true, color: "#B23A2E" },
  ]} credit="Dellmour et al. 2026, Nature — CC BY 4.0" />),
  S(T(53), "L53 one line, older lakes", (d) => <TextCard dur={d} title="للمقارنة فقط" titleAt={0.2} lines={[
    { text: "خط واحد في صحراء هائلة", at: 0.6, size: 56 },
    { text: "لبحيرات أقدم بكثير: ≈ ١٢٢–٦٧ ألف سنة", at: LINES[52].w[6][1] - LS(53), size: 56 },
    { text: "لا يحسم أمر الربع الخالي كله", at: LINES[52].w[11][1] - LS(53), tag: "o", size: 50 },
  ]} credit="Dellmour et al. 2026, Nature — CC BY 4.0" />),
  S(LINES[52].w[17][1], "L53 lake ≠ people", (d) => <Statement dur={d} text="بحيرة قديمة وحدها" second={{ text: "ليست دليلًا على بشر", at: 1.0 }} />),
  // v2: v1 framed the JMI18 panel boxes under a "trench JMI8" caption — now framed on the JMI7/JMI8 trench labels
  S(T(54), "L54 back at Misma", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.64, y: 0.86, z: 1.8 }} />),
  S(T(54, 6.6), "L54 JMI8 card", (d) => <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1100} aspect={A3} a={{ x: 0.64, y: 0.86, z: 1.8 }} b={{ x: 0.65, y: 0.86, z: 1.95 }} dim={0.25}>
    <Slip y={380} w={1100} align="center" lines={[
      { text: `خندق JMI8 — تأريخ ضوئي: ${ar("12.0")} ± ${ar("1.8")} ألف سنة`, at: 0.3, tag: "m", size: 44 },
      { text: "نشاط بشري ≠ تاريخ النقش", at: 1.4, size: 44 },
    ]} />
  </Fig>),
  S(T(55), "L55 yes, people", (d) => <Fig img={IMG.f3cR} dur={d} a={{ x: 0.5, y: 0.5, z: 1.0 }} b={{ x: 0.55, y: 0.45, z: 1.12 }}>
    <Slip y={850} w={900} align="center" lines={[{ text: "عاش هنا بشر قبل نحو ١٢ ألف سنة", at: 0.6, tag: "m", size: 40 }]} />
  </Fig>),
  S(LINES[54].w[13][1], "L55 open question", (d) => <Fig img={IMG.f3cFull} dur={d} a={{ x: 0.5, y: 0.5, z: 1.06 }} b={{ x: 0.5, y: 0.5, z: 1.0 }}>
    <Slip y={850} w={900} align="center" lines={[{ text: "متى نُقش كل حيوان؟ سؤال مفتوح", at: 0.5, tag: "o", size: 40 }]} />
  </Fig>),
  S(LINES[54].w[25][1], "L55 last image (Fig. 3A — fallback for morning light)", (d) => <AbsoluteFill>
    <Fig img={IMG.f3a} dur={d} fit="contain" maxW={1180} aspect={A3} a={{ x: 0.5, y: 0.45, z: 1.0 }} b={{ x: 0.5, y: 0.42, z: 1.08 }} credit={false} />
    <Credit />
    <FadeOut dur={d} d={1.6} />
  </AbsoluteFill>),
];

export const E4Review: React.FC<{ brand: Brand; audio?: string }> = ({ brand, audio = "" }) => {
  const { fps, width, height } = useVideoConfig();
  const end = Math.round(E4_DURATION_S * fps);
  const shots = [...SHOTS].sort((a, b) => a.t - b.t);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {shots.map((s, i) => {
          const isOverlay = s.name.endsWith("kicker");
          const from = Math.round(s.t * fps);
          let nextIdx = i + 1;
          while (!isOverlay && nextIdx < shots.length && shots[nextIdx].name.endsWith("kicker")) nextIdx++;
          const to = isOverlay ? from + Math.round(4.2 * fps) : nextIdx < shots.length ? Math.round(shots[nextIdx].t * fps) : end;
          const dur = Math.max(1, to - from);
          return (
            <Sequence key={i} from={from} durationInFrames={dur} name={s.name} layout="absolute-fill">
              {s.el(dur / fps)}
            </Sequence>
          );
        })}
        <FilmLook grain={0.18} vignette={0.18} />
        {audio && <Audio src={staticFile(audio)} />}
      </AbsoluteFill>
    </ThemeProvider>
  );
};
