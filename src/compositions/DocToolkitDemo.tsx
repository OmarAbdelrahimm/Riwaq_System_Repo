import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemeProvider } from "../engine/theme";
import type { Brand } from "../engine/types";
import {
  FilmLook,
  CloudPass,
  TornWipe,
  ParallaxStill,
  ForensicKenBurns,
  HandCircle,
  LeaderLabel,
  HighlightText,
  TypewriterText,
  StampHit,
  CountUpYear,
  TornPaperInsert,
  RedTimeline,
  MapRegion,
  prog,
} from "../components/doc";

/**
 * Visual test-bench for the documentary toolkit (NOT an episode).
 * Uses public-domain images already in the repo (Baghdad project, PD-Art) and
 * AI images labelled «إعادة تصوّر». Render a still per beat to check the look:
 *   npx remotion still src/index.ts DocToolkitDemo out.png --frame=<f>
 */
const IMG = "projects/WHAT_IF_BAGHDAD_NEVER_FELL/img/";

/** every shot must move: a 1.00→1.04 push keeps type cards alive (pacing_qc "frozen" rule) */
const SlowPush: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.04 * prog(frame, fps, 0, dur)})` }}>{children}</AbsoluteFill>;
};

export const DocToolkitDemo: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const s = (sec: number) => Math.round(sec * fps);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {/* 0–4 s  forensic Ken Burns → settle on the detail + hand circle */}
        <Sequence from={0} durationInFrames={s(4)}>
          <ForensicKenBurns image={IMG + "pd01_bagdad1258_siege.jpg"} dur={4} focus={{ x: 0.62, y: 0.38 }} crop={1.8} zoom={1.1} tEnd={3.2} filter="sepia(.25) contrast(1.05)" />
          <HandCircle cx={width / 2} cy={height / 2} rx={210} at={3.1} seed="demo1" />
        </Sequence>

        {/* 4–8 s  2.5D parallax: BG plate + foreground card */}
        <Sequence from={s(4)} durationInFrames={s(4)}>
          <ParallaxStill
            dur={4}
            dof={3}
            layers={[
              { src: IMG + "img10_river_night.jpg", depth: 0 },
              { src: IMG + "pd04_ghazan_oljaitu.jpg", depth: 1, width: 620, x: -380, y: 40 },
            ]}
          />
          <div style={{ position: "absolute", left: 60, bottom: 40, color: "#C2A469", fontSize: 22, fontFamily: "IBM Plex Sans Arabic", direction: "rtl" }}>
            خلفية: إعادة تصوّر (AI) · المقدمة: جامع التواريخ، BnF، ملك عام
          </div>
        </Sequence>
        <Sequence from={s(7.5)} durationInFrames={s(1)}>
          <CloudPass dur={1} />
        </Sequence>

        {/* 8–12 s  Vox-style map: region bloom + border draw + route + leader label */}
        <Sequence from={s(8)} durationInFrames={s(4)}>
          <MapRegion
            dur={4}
            focus={{ x: 1100, y: 520, zoom: 1.25 }}
            regions={[{ d: "M980,420 C1060,360 1220,380 1260,470 C1300,560 1180,650 1060,620 C960,600 920,500 980,420 Z", at: 0.4 }]}
            borders={[{ d: "M700,300 L900,280 L1050,330 L1300,320 L1420,420 L1380,640 L1150,720 L880,690 L720,560 Z", at: 0.1, dur: 1.4 }]}
            routes={[{ d: "M500,760 C700,700 860,640 1080,520", at: 1.2, dur: 1.4, dashed: true }]}
          >
            <LeaderLabel from={[1080, 520]} to={[1450, 300]} label="بغداد" sub="١٢٥٨م · مخطط توضيحي" at={2.2} ring={60} colorKey="ink_deep" />
          </MapRegion>
        </Sequence>

        {/* 12–16 s  red timeline (RTL) */}
        <Sequence from={s(12)} durationInFrames={s(4)}>
          <RedTimeline
            bg="ink"
            events={[
              { year: 1251, label: "قوريلتاي", t: 0.3 },
              { year: 1256, label: "سقوط ألموت", t: 1.2 },
              { year: 1258, label: "حصار بغداد", t: 2.1 },
              { year: 1260, label: "عين جالوت", t: 3.0 },
            ]}
          />
        </Sequence>
        <Sequence from={s(15.7)} durationInFrames={s(0.6)}>
          <TornWipe dur={0.6} />
        </Sequence>

        {/* 16–20 s  archive inserts on dark texture + stamp + typewriter date */}
        <Sequence from={s(16)} durationInFrames={s(4)}>
          <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #2a261f 0%, #12110f 80%)" }} />
          <TornPaperInsert image={IMG + "pd02_bagdad1258_crop43.jpg"} x={1240} y={500} w={620} at={0.1} rotate={-4} caption="جامع التواريخ · BnF · ملك عام" seed="a" />
          <TornPaperInsert image={IMG + "img07_sealed_letter.jpg"} x={620} y={560} w={480} at={0.6} rotate={5} from="left" caption="إعادة تصوّر (AI)" bw={false} seed="b" />
          <StampHit text="سُلِّمت" x={760} y={380} at={1.6} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 90, textAlign: "center" }}>
            <TypewriterText text="10 FEB 1258" dir="ltr" at={1.9} cps={10} size={46} colorKey="parchment" letterSpacing={6} />
          </div>
        </Sequence>

        {/* 20–24 s  kinetic type: highlight + count-up year */}
        <Sequence from={s(20)} durationInFrames={s(4)}>
          <SlowPush dur={4}>
          <AbsoluteFill style={{ backgroundColor: "#F3EBDB", justifyContent: "center", alignItems: "center", gap: 30 }}>
            <CountUpYear from={1200} to={1258} at={0.1} dur={1.3} colorKey="seal_red" />
            <div style={{ direction: "rtl" }}>
              <HighlightText text="مدينة لم يتوقع أحد سقوطها" at={1.6} colorKey="ink_deep" barKey="gold_pale" barOpacity={0.9} size={72} />
            </div>
          </AbsoluteFill>
          </SlowPush>
        </Sequence>

        <FilmLook grain={0.18} dust scratches seed="demo" />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
