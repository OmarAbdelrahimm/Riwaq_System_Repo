import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { ThemeProvider } from "../engine/theme";
import type { Brand } from "../engine/types";
import {
  FilmLook,
  FocusPull,
  Loupe,
  DetailLift,
  LightSweep,
  DustMotes,
  PhotoDeal,
  PortraitArch,
  FigureCard,
  QuoteSlip,
  CompareCards,
  PhotoBed,
  LaidPaper,
} from "../components/doc";

/**
 * Focus FX v2 + Cards kit v2 — visual bench (NOT an episode). 45 s, 9 beats, hard cuts.
 * Uses cleared E2 assets only (AI R* logged as «إعادة تصور» in assets_E2.csv; PD archive A01 A05 A07).
 * Per owner rules there are no tags/HUD/AI labels in frame; only content text.
 *   npx remotion still src/index.ts FocusFXBench out.png --frame=<f>
 */
const P = "projects/THE_TRIAL_OF_COFFEE/";
const R = (n: string) => P + "ai/" + n + ".jpg";
const A = (n: string) => P + "archive/" + n + ".jpg";

export const FOCUS_BENCH_BEATS: { id: string; from: number; dur: number }[] = [
  { id: "rack_focus", from: 0, dur: 5.5 },
  { id: "loupe", from: 5.5, dur: 5.5 },
  { id: "detail_lift", from: 11, dur: 5.5 },
  { id: "photo_deal", from: 16.5, dur: 5 },
  { id: "portrait_arch", from: 21.5, dur: 4.5 },
  { id: "figure_card", from: 26, dur: 4.5 },
  { id: "quote_slip", from: 30.5, dur: 4.5 },
  { id: "compare", from: 35, dur: 5.5 },
  { id: "iris_light", from: 40.5, dur: 4.5 },
];
export const FOCUS_BENCH_DURATION_S = 45;

export const FocusFXBench: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const s = (sec: number) => Math.round(sec * fps);
  const B = Object.fromEntries(FOCUS_BENCH_BEATS.map((b) => [b.id, b]));
  const Seq: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
    <Sequence from={s(B[id].from)} durationInFrames={s(B[id].dur)}>{children}</Sequence>
  );
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {/* 1 · rack focus: the papers on the table → the elder who speaks → the one who answers */}
        <Seq id="rack_focus">
          <FocusPull image={R("R09_council_judges_hall")} dur={5.5} stops={[
            { at: 0.5, x: 0.52, y: 0.8, rx: 0.2, ry: 0.17 },
            { at: 2.3, x: 0.41, y: 0.58, rx: 0.09, ry: 0.17 },
            { at: 3.9, x: 0.6, y: 0.59, rx: 0.09, ry: 0.17 },
          ]} dim={0.42} />
          <DustMotes seed="b1" count={26} opacity={0.4} />
        </Seq>

        {/* 2 · loupe over the botanical plate: flowers → the cherry */}
        <Seq id="loupe">
          <Loupe image={A("A01_Coffea_arabica_Koehler_1887")} dur={5.5} mag={2.1} r={200} filter="sepia(.15)" path={[
            { at: 0.5, x: 0.53, y: 0.27 },
            { at: 2.6, x: 0.6, y: 0.48 },
            { at: 3.9, x: 0.68, y: 0.82 },
          ]} />
        </Seq>

        {/* 3 · detail lift: the coffee pot and cups leave the street scene and land as a mounted print */}
        <Seq id="detail_lift">
          <DetailLift image={R("R17_tahtakale_first_coffeehouse_1554")} dur={5.5} region={{ x: 0.455, y: 0.69, w: 0.155, h: 0.2 }} at={0.6} to={{ x: 0.25, y: 0.42 }} scale={2.15} rot={-3} note="أول مقهى" />
        </Seq>

        {/* 4 · photo deal: five places dealt on the beat, one comes forward */}
        <Seq id="photo_deal">
          <PhotoDeal dur={5} images={[R("R03_yemen_sufi_night_dhikr"), R("R05_mocha_harbour_dhows"), R("R07_students_riwaq_cups"), R("R08_mecca_coffeehouse_market"), R("R12_crier_burning_sacks"), R("R15_cairo_riot_smashed_pots")]} gap={0.32} focusIndex={2} focusAt={2.7} />
        </Seq>

        {/* 5 · portrait in the arcade arch */}
        <Seq id="portrait_arch">
          <PortraitArch dur={4.5} image={A("A07_Qansuh_al_Ghuri_Altissimo")} name="قانصوه الغوري" years="1501 — 1516" focal={{ x: 50, y: 22 }} ground={<LaidPaper seed="pa" dur={4.5} tone={0.4} />} />
        </Seq>

        {/* 6 · figure card on a defocused chapter photo */}
        <Seq id="figure_card">
          <FigureCard dur={4.5} from={50} value={600} unit="مقهى في إسطنبول" note="بدأت بخمسين" ground={<PhotoBed image={R("R17_tahtakale_first_coffeehouse_1554")} dur={4.5} />} />
        </Seq>

        {/* 7 · quote slip */}
        <Seq id="quote_slip">
          <QuoteSlip dur={4.5} text="المشكلة في الهيئة… لا في البُنّ" stress="الهيئة" cps={18} ground={<PhotoBed image={R("R01_mecca_night_circle_1511")} dur={4.5} seed="q" />} />
        </Seq>

        {/* 8 · compare: two bans, two cities */}
        <Seq id="compare">
          <CompareCards dur={5.5}
            a={{ image: R("R19_istanbul_fire_1633"), note: "إسطنبول ١٦٣٣" }}
            b={{ image: A("A05_Charles_II_JM_Wright"), note: "لندن ١٦٧٥", focal: { x: 50, y: 22 }, filter: "sepia(.25)" }}
            beats={[{ at: 2.0, on: "a" }, { at: 3.7, on: "b" }]}
            ground={<PhotoBed image={R("R02_muhtasib_alley_lamps_out")} dur={5.5} seed="c" light={0.5} />} />
        </Seq>

        {/* 9 · soft iris on the scales + raking light + dust in the beam */}
        <Seq id="iris_light">
          <FocusPull image={R("R10_two_physicians_testify")} dur={4.5} stops={[{ at: 0.3, x: 0.44, y: 0.58, rx: 0.12, ry: 0.2 }]} dim={0.42} blur={7} />
          <LightSweep at={1.4} dur={1.8} opacity={0.35} />
          <DustMotes seed="b9" count={40} beam opacity={0.6} />
        </Seq>

        <FilmLook />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
