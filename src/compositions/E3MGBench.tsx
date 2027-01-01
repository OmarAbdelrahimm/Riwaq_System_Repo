import React from "react";
import { AbsoluteFill, Img, Sequence } from "remotion";
import { ThemeProvider } from "../engine/theme";
import type { Brand } from "../engine/types";
import { FilmLook, LaidPaper, ShockBoard, DotGrid, RadialSessions, ReelDeck, BigStat, PhotoAnnotate, PhotoPrint, src } from "../components/doc";

/** E3 motion-graphics bench (2026-12-09): 7 × 5 s. Designed shots never sit on a flat fill (owner rule):
 *  blurred chapter-photo backdrop or laid paper. Review stills only — not the episode. */
const AI = "projects/THE_OBEDIENCE_TAPES/ai/";
const ST = "projects/THE_OBEDIENCE_TAPES/stock/";
export const Backdrop: React.FC<{ image: string; dim?: number }> = ({ image, dim = 0.42 }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={src(image)} style={{ width: "110%", height: "110%", marginLeft: "-5%", marginTop: "-3%", objectFit: "cover", filter: `blur(7px) sepia(.55) brightness(${dim})` }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 100%)" }} />
  </AbsoluteFill>
);
const S = 150;
export const E3MGBench: React.FC<{ brand: Brand }> = ({ brand }) => (
  <ThemeProvider brand={brand} width={1920} height={1080} aspect="16x9">
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={S}><Backdrop image={AI + "R01_lab_1961_teacher_hand_up.jpg"} /><ShockBoard lit={30} at={0.3} dur={3.4} focus={30} /></Sequence>
      <Sequence from={S} durationInFrames={S}><LaidPaper seed="dg"><DotGrid total={40} lit={26} cols={10} caption="٢٦ من ٤٠" /></LaidPaper></Sequence>
      <Sequence from={S * 2} durationInFrames={S}><Backdrop image={AI + "R08_archive_boxes_tape_reels_up.jpg"} dim={0.35} /><RadialSessions /></Sequence>
      <Sequence from={S * 3} durationInFrames={S}><LaidPaper seed="rd"><ReelDeck scale={0.95} y={500} /></LaidPaper></Sequence>
      <Sequence from={S * 4} durationInFrames={S}><Backdrop image={AI + "R14_2026_listening_desk_up.jpg"} /><BigStat size={180} value="48.4%" label="من تسلسلات المطيعين خرقت الإجراء" accent /></Sequence>
      <Sequence from={S * 5} durationInFrames={S}>
        <PhotoAnnotate image={AI + "R01_lab_1961_teacher_hand_up.jpg"} at={0.5} every={1}
          points={[{ x: 680, y: 840, lx: 520, ly: 640, text: "المعلّم", num: 1 }, { x: 470, y: 260, lx: 720, ly: 170, text: "المجرِّب", num: 2 }, { x: 330, y: 560, lx: 300, ly: 420, text: "الجهاز: ٣٠ مفتاحًا", num: 3 }]} />
      </Sequence>
      <Sequence from={S * 6} durationInFrames={S}>
        <LaidPaper seed="px">
          <PhotoPrint image={ST + "P03_pexels_8197364_tape_recorder_studio.jpg"} x={720} y={520} w={760} h={507} rot={-3} at={0.2} />
          <PhotoPrint image={ST + "P06_pexels_3587496_headphones_mic.jpg"} x={1340} y={560} w={380} h={616} rot={4} at={0.7} from="right" />
        </LaidPaper>
      </Sequence>
      <FilmLook />
    </AbsoluteFill>
  </ThemeProvider>
);
