import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { ThemeProvider } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook, ForensicKenBurns, WhipPan, PageFlip, HandNote, TypewriterText, HandCircle, ArcadeProgress } from "../components/doc";

/**
 * Brand 2.0 bench (NOT an episode): WhipPan, PageFlip, HandNote (Aref Ruqaa),
 * typewriter date (IBM Plex Mono), grain 0.30 overlay. 9 s.
 */
const IMG = "projects/WHAT_IF_BAGHDAD_NEVER_FELL/img/";

const Still: React.FC<{ f: string; focus?: { x: number; y: number }; dur?: number; filter?: string }> = ({ f, focus = { x: 0.5, y: 0.5 }, dur = 4, filter }) => (
  <ForensicKenBurns image={IMG + f} dur={dur} focus={focus} zoom={1.1} tEnd={dur} filter={filter} />
);

export const BrandV2Bench: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { fps, width, height } = useVideoConfig();
  const s = (x: number) => Math.round(x * fps);
  return (
    <ThemeProvider brand={brand} width={width} height={height} aspect="16x9">
      <AbsoluteFill style={{ backgroundColor: "#1C1B19" }}>
        {/* 0–3 s: manuscript + handwritten note with arrow + typewriter date */}
        <Sequence from={0} durationInFrames={s(3)}>
          <Still f="pd01_bagdad1258_siege.jpg" focus={{ x: 0.55, y: 0.45 }} dur={3} filter="sepia(.3) contrast(1.05)" />
          <HandCircle cx={980} cy={500} rx={150} at={0.6} seed="b2" />
          <HandNote text="هنا انهار السور" x={1780} y={250} at={1.0} arrowTo={{ x: 1110, y: 470 }} colorKey="parchment" />
          <div style={{ position: "absolute", left: 90, top: 80, background: "#F3EBDB", padding: "10px 18px" }}>
            <TypewriterText text="10 FEB 1258 · BAGHDAD" at={0.3} cps={16} size={34} font="mono" dir="ltr" />
          </div>
        </Sequence>
        {/* 3–6 s: whip pan to a new place (cut at 3.0) */}
        <Sequence from={s(2.5)} durationInFrames={s(3.5)}>
          <WhipPan at={0.5} a={<Still f="pd01_bagdad1258_siege.jpg" focus={{ x: 0.55, y: 0.45 }} dur={1} />} b={<Still f="img05_alamut.jpg" dur={3} />} />
        </Sequence>
        {/* 6–9 s: page flip into the next chronicle (cut at 6.5) */}
        <Sequence from={s(5.8)} durationInFrames={s(3.2)}>
          <PageFlip at={0.7} a={<Still f="img05_alamut.jpg" dur={1.5} />} b={<Still f="pd04_ghazan_oljaitu.jpg" dur={3} filter="sepia(.2)" />} />
        </Sequence>
        {/* 9–11 s: signature chapter card */}
        <Sequence from={s(9)} durationInFrames={s(2)}>
          <ArcadeProgress total={5} current={3} kicker="الفصل الثالث" title="ليلة السور" />
        </Sequence>
        <FilmLook dust />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
